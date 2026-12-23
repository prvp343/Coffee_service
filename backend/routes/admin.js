const express = require("express");
const { adminAuth, login, deleteSession } = require("../auth/adminAuth");

const router = express.Router();

router.use((request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});

router.post("/login", login);

router.get("/session", adminAuth, (request, response) => {
  response.json({ authorized: true, expiresInMs: response.locals.expiresInMs });
});

router.post("/logout", adminAuth, (request, response) => {
  deleteSession(request);
  response.json({ message: "Вихід виконано" });
});

module.exports = router;
