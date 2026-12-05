import asyncio
import os
import tempfile
import unittest

import httpx

import backend.main as backend_main


class ChargeShareBackendTest(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmp_dir = tempfile.TemporaryDirectory()
        backend_main.DB_FILE = os.path.join(cls._tmp_dir.name, "test_chargeshare.db")
        backend_main.init_db()

    @classmethod
    def tearDownClass(cls):
        cls._tmp_dir.cleanup()

    async def asyncSetUp(self):
        backend_main._RATE_BUCKETS.clear()
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=backend_main.app),
            base_url="http://test",
        )

    async def asyncTearDown(self):
        await self.client.aclose()

    async def _login(self, email: str, password: str = "password123") -> dict:
        res = await self.client.post(
            "/api/v1/auth/login", json={"email": email, "password": password}
        )
        self.assertEqual(res.status_code, 200, res.text)
        return res.json()["data"]

    async def test_jwt_auth_refresh_and_unauthorized(self):
        # Missing token -> 401
        unauth = await self.client.get("/api/v1/auth/me")
        self.assertEqual(unauth.status_code, 401)

        # Forged JWT -> 401
        forged = await self.client.get(
            "/api/v1/auth/me",
            headers={"Authorization": "Bearer aaa.bbb.ccc"},
        )
        self.assertEqual(forged.status_code, 401)

        # Real login issues HS256 JWT + refreshToken
        data = await self._login("driver@chargeshare.com")
        access = data["tokens"]["accessToken"]
        refresh = data["tokens"]["refreshToken"]
        self.assertEqual(len(access.split(".")), 3)

        me = await self.client.get(
            "/api/v1/auth/me", headers={"Authorization": f"Bearer {access}"}
        )
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["data"]["email"], "driver@chargeshare.com")

        # Refresh token cannot be used as access token
        bad_use = await self.client.get(
            "/api/v1/auth/me", headers={"Authorization": f"Bearer {refresh}"}
        )
        self.assertEqual(bad_use.status_code, 401)

        # Refresh endpoint returns new access token
        ref_res = await self.client.post(
            "/api/v1/auth/refresh", json={"refreshToken": refresh}
        )
        self.assertEqual(ref_res.status_code, 200)
        self.assertIn("accessToken", ref_res.json()["data"]["tokens"])

    async def test_rbac_station_ownership_and_geo_nearby(self):
        driver = await self._login("driver@chargeshare.com")
        host = await self._login("host@chargeshare.com")
        d_hdr = {"Authorization": f"Bearer {driver['tokens']['accessToken']}"}
        h_hdr = {"Authorization": f"Bearer {host['tokens']['accessToken']}"}

        # Driver cannot create station -> 403
        forbidden = await self.client.post(
            "/api/v1/stations",
            headers=d_hdr,
            json={"name": "Illegal Station"},
        )
        self.assertEqual(forbidden.status_code, 403)

        # Host creates station with coordinates in Mumbai
        created = await self.client.post(
            "/api/v1/stations",
            headers=h_hdr,
            json={
                "name": "Powai Lake Charger",
                "connectorType": "CCS2",
                "powerOutputKW": 30,
                "pricePerKWh": 19,
                "location": {
                    "coordinates": [72.905, 19.119],
                    "address": "Hiranandani Gardens",
                    "city": "Mumbai",
                },
            },
        )
        self.assertEqual(created.status_code, 200, created.text)
        st_id = created.json()["data"]["id"]

        # Haversine nearby query around Mumbai finds stations sorted by distance
        nearby = await self.client.get(
            "/api/v1/stations/nearby?lat=19.076&lng=72.877&radius=25000"
        )
        self.assertEqual(nearby.status_code, 200)
        items = nearby.json()["data"]
        self.assertTrue(len(items) >= 2)
        self.assertTrue("distanceKm" in items[0])
        self.assertLessEqual(items[0]["distanceKm"], items[1]["distanceKm"])

        # Clean up station
        deleted = await self.client.delete(f"/api/v1/stations/{st_id}", headers=h_hdr)
        self.assertEqual(deleted.status_code, 200)

    async def test_booking_conflict_and_atomic_settlement(self):
        driver = await self._login("driver@chargeshare.com")
        d_hdr = {"Authorization": f"Bearer {driver['tokens']['accessToken']}"}
        initial_balance = driver["user"]["walletBalance"]

        # Book st_1 slot
        b1 = await self.client.post(
            "/api/v1/bookings",
            headers=d_hdr,
            json={
                "stationId": "st_1",
                "startTime": "2027-01-10T10:00:00Z",
                "endTime": "2027-01-10T11:00:00Z",
                "estimatedEnergyKWh": 12,
            },
        )
        self.assertEqual(b1.status_code, 200, b1.text)
        bk_id = b1.json()["data"]["id"]

        # Overlapping booking -> 409 Conflict
        overlap = await self.client.post(
            "/api/v1/bookings",
            headers=d_hdr,
            json={
                "stationId": "st_1",
                "startTime": "2027-01-10T10:30:00Z",
                "endTime": "2027-01-10T11:30:00Z",
                "estimatedEnergyKWh": 10,
            },
        )
        self.assertEqual(overlap.status_code, 409)

        # Invalid window (endTime <= startTime) -> 422
        bad_win = await self.client.post(
            "/api/v1/bookings",
            headers=d_hdr,
            json={
                "stationId": "st_1",
                "startTime": "2027-01-10T12:00:00Z",
                "endTime": "2027-01-10T11:00:00Z",
            },
        )
        self.assertEqual(bad_win.status_code, 422)

        # Start, pause, resume, stop charging & verify atomic wallet debit
        cs = await self.client.post(
            "/api/v1/charging/start", headers=d_hdr, json={"bookingId": bk_id}
        )
        self.assertEqual(cs.status_code, 200)
        sess_id = cs.json()["data"]["id"]

        p = await self.client.post(f"/api/v1/charging/{sess_id}/pause", headers=d_hdr)
        self.assertEqual(p.json()["data"]["status"], "paused")
        r = await self.client.post(f"/api/v1/charging/{sess_id}/resume", headers=d_hdr)
        self.assertEqual(r.json()["data"]["status"], "charging")

        stop = await self.client.post(
            "/api/v1/charging/stop", headers=d_hdr, json={"sessionId": sess_id}
        )
        self.assertEqual(stop.status_code, 200)
        settled_cost = stop.json()["data"]["cost"]
        self.assertGreater(settled_cost, 0)

        me_after = (await self.client.get("/api/v1/auth/me", headers=d_hdr)).json()["data"]
        self.assertAlmostEqual(
            me_after["walletBalance"], round(initial_balance - settled_cost, 2), places=2
        )

    async def test_health_and_validation(self):
        h = await self.client.get("/api/v1/health")
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.json()["status"], "healthy")
        self.assertEqual(h.json()["journalMode"], "wal")

        # Invalid email format on register -> 422
        bad_reg = await self.client.post(
            "/api/v1/auth/register",
            json={"email": "not-an-email", "password": "password123"},
        )
        self.assertEqual(bad_reg.status_code, 422)


if __name__ == "__main__":
    unittest.main()
