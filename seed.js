const mongoose = require('mongoose');
require('dotenv').config();

// Імпортуємо моделі, які ми створили
const TobaccoFirm = require('./models/TobaccoFirm');
const Flavor = require('./models/Flavor');
const BowlType = require('./models/BowlType');

// Підключаємося до бази даних
const db = require('./config/keys').mongoURI;

mongoose
    .connect(db)
    .then(() => console.log('MongoDB Connected...'))
    .catch(err => console.log(err));

// Створюємо функцію для додавання даних
const seedDatabase = async () => {
    try {
        // 1. Очищуємо колекції, щоб уникнути дублювання
        await TobaccoFirm.deleteMany({});
        await Flavor.deleteMany({});
        await BowlType.deleteMany({});
        console.log('Old data cleared.');

        // 2. Створюємо фірми тютюну
        const alFakher = new TobaccoFirm({ name: 'Al Fakher' });
        const serbetli = new TobaccoFirm({ name: 'Serbetli' });
        const darkside = new TobaccoFirm({ name: 'Darkside' });

        await alFakher.save();
        await serbetli.save();
        await darkside.save();
        console.log('Tobacco firms added.');

        // 3. Створюємо типи чаш
        const bowlType1 = new BowlType({ name: 'Глина' });
        const bowlType2 = new BowlType({ name: 'Силікон' });
        const bowlType3 = new BowlType({ name: 'Фаннел' });

        await bowlType1.save();
        await bowlType2.save();
        await bowlType3.save();
        console.log('Bowl types added.');

        // 4. Створюємо смаки, посилаючись на створені фірми
        const flavors = [
            { name: 'М\'ята', strength: 'Низька', firm: alFakher._id },
            { name: 'Виноград', strength: 'Низька', firm: alFakher._id },
            { name: 'Лимон', strength: 'Низька', firm: alFakher._id },
            { name: 'Яблуко', strength: 'Середня', firm: alFakher._id },
            { name: 'Кола', strength: 'Середня', firm: alFakher._id },

            { name: 'Чорниця', strength: 'Середня', firm: serbetli._id },
            { name: 'Жуйка з м\'ятою', strength: 'Низька', firm: serbetli._id },
            { name: 'Малина', strength: 'Висока', firm: serbetli._id },

            { name: 'Лимонний пиріг', strength: 'Висока', firm: darkside._id },
            { name: 'Полуниця', strength: 'Висока', firm: darkside._id },
            { name: 'Банан', strength: 'Середня', firm: darkside._id },
        ];

        await Flavor.insertMany(flavors);
        console.log('Flavors added.');

        console.log('Database seeded successfully!');
        process.exit();
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};

seedDatabase();