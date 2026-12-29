const express = require("express");
const router = express.Router();
const { getModules, getLibrary, createModule, updateModule, deleteModule } = require("../controllers/moduleController");
const validateDomain = require("../middlewares/domainMiddleware");
const { createWriteAccess } = require("../middlewares/writeAccess");

const canWrite = createWriteAccess();

router.get("/library", getLibrary);
router.get("/", validateDomain, getModules);
router.post("/", validateDomain, canWrite, createModule);
router.put("/:id", validateDomain, canWrite, updateModule);
router.delete("/:id", validateDomain, canWrite, deleteModule);

module.exports = router;
