# Week 6 – স্ক্রিনশট গাইড (মাত্র ৫টি)

কোড আর `.env` আমি আগেই তোমার ল্যাপটপে রেখে দিয়েছি: `Full Stack part 2\week6\movie-api`।
`.env`-এ একটা র‍্যান্ডম `JWT_SECRET` বসানো আছে। কিছু বদলাতে হবে না, আর `.env` ফাইল কখনো স্ক্রিনশটে দেখিও না।

## ধাপ ১: প্রজেক্ট খোলো আর চালাও
1. **VS Code** খোলো → **File** → **Open Folder** → `Full Stack part 2\week6\movie-api` → **Select Folder**।
2. উপরের মেনু থেকে **Terminal** → **New Terminal**।
3. টাইপ করো `npm install` → **Enter**। শেষ হওয়া পর্যন্ত অপেক্ষা করো।

## ধাপ ২: pgAdmin-এ টেবিল বানাও
1. **pgAdmin 4** খোলো → বাম পাশে **Servers** → **PostgreSQL 19** → **Databases** → **backend_course**-এ একবার ক্লিক করো।
2. উপরে **Tools** → **Query Tool**।
3. Query Tool-এ **ফোল্ডার আইকন (Open File)** → `week6\movie-api\database.sql` খোলো → **F5** চাপো (movies আবার ১–৩ হবে)।
4. আবার **ফোল্ডার আইকন** → `users.sql` খোলো → **F5**। নিচে খালি `users` টেবিল দেখাবে। ✅
   (যদি লেখে "relation users already exists" – তাহলে টেবিল আগেই আছে, সমস্যা নেই।)

## ধাপ ৩: সার্ভার চালু করো
1. VS Code টার্মিনালে টাইপ করো `npm start` → **Enter**।
2. লেখা আসবে `Movie API running on http://localhost:3001`। টার্মিনাল বন্ধ করবে না।

## ধাপ ৪: দুইজন ইউজার রেজিস্টার করো
1. VS Code-এ বাম পাশ থেকে `requests.http` খোলো।
2. **### 1. Register a new user**-এর নিচে ছোট লেখা **Send Request**-এ ক্লিক করো → ডান পাশে `201` আসবে।
3. **### 3. Register the future admin**-এর **Send Request** ক্লিক করো → `201`।
4. এখন pgAdmin-এ যাও → **ফোল্ডার আইকন** → `make-admin.sql` খোলো → **F5**। নিচে `admin@example.com`-এর role **admin** দেখাবে।

## 📸 স্ক্রিনশট ১: users টেবিলে bcrypt hash
1. pgAdmin Query Tool-এ সব মুছে লেখো: `SELECT * FROM users;` → **F5**।
2. নিচে দুইটা row আসবে, `password_hash` কলামে `$2b$10$...` দেখা যাবে।
3. **Windows + Shift + S** চাপো → টেবিলের অংশটা মাউস দিয়ে টেনে সিলেক্ট করো।
4. চ্যাটে **Ctrl + V** দিয়ে পেস্ট করো। নাম: `01-pgadmin-users-hash.png`

## 📸 স্ক্রিনশট ২: Login → token
1. VS Code-এ `requests.http`-এ **### 5. Login as user**-এর **Send Request** ক্লিক করো।
2. ডান পাশে `200 OK` আর `"token": "eyJ..."` আসবে। (এটা টেস্ট টোকেন, ১ ঘণ্টা পর নিজেই বাতিল হয়ে যায়, তাই দেখালে সমস্যা নেই।)
3. **Windows + Shift + S** → বাম পাশের রিকোয়েস্ট আর ডান পাশের রেসপন্স একসাথে সিলেক্ট করো → চ্যাটে পেস্ট। নাম: `02-login-token.png`
4. এরপর **### 6. Login as admin**-এর **Send Request**-ও ক্লিক করো (স্ক্রিনশট লাগবে না)।

## 📸 স্ক্রিনশট ৩: টোকেন ছাড়া → 401
1. **### 12. POST without token**-এর **Send Request** ক্লিক করো।
2. ডান পাশে `401 Unauthorized` আর `AUTHENTICATION_REQUIRED` আসবে।
3. স্ক্রিনশট নিয়ে চ্যাটে পেস্ট। নাম: `03-post-no-token-401.png`
4. এরপর **### 14. POST with user token**-এর **Send Request** ক্লিক করো → `201` (movie 4 তৈরি হলো, স্ক্রিনশট লাগবে না)।

## 📸 স্ক্রিনশট ৪: user টোকেন দিয়ে DELETE → 403
1. **### 20. DELETE with user token**-এর **Send Request** ক্লিক করো।
2. ডান পাশে `403 Forbidden` আর `FORBIDDEN` আসবে।
3. স্ক্রিনশট নিয়ে চ্যাটে পেস্ট। নাম: `04-delete-user-token-403.png`

## 📸 স্ক্রিনশট ৫: admin টোকেন দিয়ে DELETE → 204
1. **### 21. DELETE with admin token**-এর **Send Request** ক্লিক করো।
2. ডান পাশে `204 No Content` আসবে।
3. স্ক্রিনশট নিয়ে চ্যাটে পেস্ট। নাম: `05-delete-admin-204.png`

৫টা স্ক্রিনশট চ্যাটে পাঠালেই হবে। আমি নিজেই সেগুলো সেভ করে ডায়েরি আবার বানিয়ে দেব। 🎉

### কিছু ভুল হলে
- `JWT_SECRET is missing` → `.env` ফাইলটা `week6\movie-api`-এর ভেতরে আছে কিনা দেখো, তারপর আমাকে বলো।
- `password authentication failed` → `.env`-এ PostgreSQL পাসওয়ার্ড ভুল। পাসওয়ার্ড আমাকে পাঠাবে না, শুধু বলো, আমি গাইড করব।
- টেস্ট ৫/৬-এর আগে ১৪, ২০ বা ২১ চালালে `{{userToken}}` খালি থাকে → আগে ৫ আর ৬ আবার Send করো।
