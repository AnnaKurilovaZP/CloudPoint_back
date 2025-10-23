const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");

// 🔑 твій токен
const token = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4YzJhOWM0NGQyMmU0M2I0MWY3MzVhYSIsImZpcnN0TmFtZSI6IkpvaG4iLCJsYXN0TmFtZSI6IkRvZSIsImlzQWRtaW4iOmZhbHNlLCJpYXQiOjE3NTg2MjA5NDIsImV4cCI6MTc1ODY1Njk0Mn0.v-M2HYYnj4JeNjSNDT3qFkdAtkiMLlIWxa8Nc_0rPHU";

// 📂 шлях до файлу (дві зворотні косі, бо Windows)
const filePath = "C:\\Users\\Professional\\Desktop\\test.jpeg";

async function uploadImage() {
    try {
        const formData = new FormData();
        formData.append("image", fs.createReadStream(filePath));

        const response = await axios.post("http://localhost:4000/api/posts/upload", formData, {
            headers: {
                ...formData.getHeaders(),
                Authorization: token,
            },
        });

        console.log("✅ Завантаження успішне:", response.data);
    } catch (error) {
        console.error("❌ Повна помилка:", error.toString());
        if (error.response) {
            console.error("👉 Сервер повернув:", error.response.status, error.response.data);
        } else if (error.request) {
            console.error("👉 Сервер не відповів:", error.request);
        } else {
            console.error("👉 Axios error:", error.message);
        }
    }
}

uploadImage();