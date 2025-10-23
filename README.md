CloudPoint Back-End (Individual Adaptation)

This repository contains the backend part of the individual CloudPoint project, providing API functionality for the frontend application.

The base architecture and database structure were initially provided by the training organization.
However, all functionality, business logic, API extensions, and custom improvements were developed independently by me to align with the unique concept and requirements of the CloudPoint application.

Role and Adaptation

The CloudPoint backend serves as the core system for cloud storage, user management, and file structure operations.

Key Improvements

API Adaptation:
Modified and expanded endpoints to support key functionality — including file and folder hierarchy management, data structures, and synchronization with the frontend logic.

Database Extension:
Enhanced and extended the MongoDB schema to support unique entities and data relationships required for the custom frontend experience.

Cloudinary Integration:
Implemented a complete system for file storage and management (images, documents, media) through the Cloudinary cloud service.

Tech Stack

Language / Runtime: Node.js
Framework: Express.js
Database: MongoDB
ORM / ODM: Mongoose
Cloud Storage: Cloudinary
Authentication: JWT (JSON Web Tokens)




CloudPoint Back-End (Індивідуальна Адаптація)

Цей репозиторій містить бекенд-частину індивідуального проекту CloudPoint, яка забезпечує API-функціональність для фронтенд-застосунку.

Базова архітектура та структура бази даних були надані навчальною компанією. Однак, весь функціонал, бізнес-логіка, доопрацювання та розширення API були виконані мною індивідуально, відповідно до унікальної концепції та вимог застосунку CloudPoint.

Роль та Адаптація проекту

Бекенд CloudPoint виконує функції хмарного сховища, керування користувачами та файловою структурою.

Ключові доопрацювання:
1. Адаптація API: Модифікація ендпоінтів для забезпечення необхідної функціональності, зокрема для керування файловою ієрархією (папки, файли, структури даних) згідно з концепцією CloudPoint.
2. Розширення бази даних: Доопрацювання або розширення схеми бази даних для підтримки унікальних сутностей, необхідних для роботи авторського фронтенду.
3. Інтеграція Cloudinary: Реалізовано повноцінний механізм для зберігання та керування файлами (зображення, документи тощо) за допомогою хмарного сервісу Cloudinary.

Технологічний Стек

Мова/Середовище: Node.js
Фреймворк: Express.js
База даних: MongoDB
ORM/ODM: Mongoose (для взаємодії з MongoDB)
Хмарне сховище: Cloudinary (для зберігання файлів)

Авторизація:  JWT (JSON Web Tokens)
