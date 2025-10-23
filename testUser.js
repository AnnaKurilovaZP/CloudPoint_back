const mongoose = require('mongoose');
require('dotenv').config();
const bcrypt = require('bcryptjs');

const User = require('./models/User');

const db = require('./config/keys').mongoURI;

mongoose.connect(db)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.log(err));

const createTestUser = async () => {
    try {
        const existingUser = await User.findOne({ email: 'john123@example.com' });
        if (existingUser) {
            console.log('Test user already exists. Deleting...');
            await User.deleteOne({ email: 'john@example.com' });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash('password123', salt);

        const newUser = new User({
            // ❗ Додаємо поле `login` тут
            login: 'johndoe1',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john123@example.com',
            password: passwordHash,
            isAdmin: true
        });

        await newUser.save();
        console.log('Test user created successfully!');
        process.exit();
    } catch (err) {
        console.error('Error creating user:', err);
        process.exit(1);
    }
};

createTestUser();