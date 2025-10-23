const express = require('express');
const router = express.Router();

const Flavor = require('../models/Flavor');
const TobaccoFirm = require('../models/TobaccoFirm');
const BowlType = require('../models/BowlType');

// Отримати всі фірми тютюну
router.get('/firms', async (req, res) => {
    try {
        const firms = await TobaccoFirm.find({});
        res.json(firms);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Отримати всі типи чаш

router.get('/bowl-types', async (req, res) => {
    try {
        const bowlTypes = await BowlType.find({});
        res.json(bowlTypes);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

// Отримати смаки, відфільтровані за фірмою та міцністю
router.get('/flavors', async (req, res) => {
    const { firmId, strength } = req.query; // Отримуємо параметри з запиту
    try {
        const flavors = await Flavor.find({ firm: firmId, strength: strength }); // Використовуємо Flavor
        res.json(flavors);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;