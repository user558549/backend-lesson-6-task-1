require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const mongoose = require("mongoose");

const Request = require("./models/Request");
const { requireAuth } = require("./middleware/auth");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const SESSION_SECRET = process.env.SESSION_SECRET || "change-this-secret";
const OPERATOR_EMAIL = process.env.OPERATOR_EMAIL || "operator@clinic.test";
const OPERATOR_PASSWORD = process.env.OPERATOR_PASSWORD || "operator123";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    console.log(`Database: ${mongoose.connection.name}`);
    console.log(`Requests collection: ${Request.collection.name}`);
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: MONGO_URI }),
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 8,
    },
  }),
);

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/login", (req, res) => {
  if (req.session.user) {
    return res.redirect("/admin");
  }

  return res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/admin", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.get("/admin.html", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.use(express.static(path.join(__dirname, "public")));

app.post("/api/requests", async (req, res) => {
  try {
    const fullName = String(req.body.fullName || "").trim();
    const phone = String(req.body.phone || "").trim();
    const problem = String(req.body.problem || "").trim();
    const digitsOnly = phone.replace(/\D/g, "");

    if (fullName.length < 2) {
      return res
        .status(400)
        .json({ message: "Укажите ФИО минимум из 2 символов." });
    }

    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      return res
        .status(400)
        .json({ message: "Укажите корректный номер телефона." });
    }

    const request = await Request.create({
      fullName,
      phone,
      problem,
    });

    return res.status(201).json({
      message: "Заявка успешно отправлена.",
      requestId: request._id,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res
        .status(400)
        .json({ message: Object.values(error.errors)[0].message });
    }

    console.error("Create request error:", error);
    return res
      .status(500)
      .json({ message: "Не удалось отправить заявку. Попробуйте позже." });
  }
});

app.post("/api/login", (req, res) => {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();
  const password = String(req.body.password || "");

  if (
    email !== OPERATOR_EMAIL.toLowerCase() ||
    password !== OPERATOR_PASSWORD
  ) {
    return res.status(401).json({ message: "Неверный email или пароль." });
  }

  req.session.user = { email: OPERATOR_EMAIL };
  return res.json({ message: "Вход выполнен." });
});

app.post("/api/logout", requireAuth, (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({ message: "Не удалось выйти из системы." });
    }

    res.clearCookie("connect.sid");
    return res.json({ message: "Вы вышли из системы." });
  });
});

app.get("/api/me", requireAuth, (req, res) => {
  res.json({ email: req.session.user.email });
});

app.get("/api/debug-db", requireAuth, (req, res) => {
  res.json({
    database: mongoose.connection.name,
    collection: Request.collection.name,
    readyState: mongoose.connection.readyState,
  });
});

app.get("/api/requests", requireAuth, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      50,
    );
    const search = String(req.query.search || "").trim();
    const sortBy = ["fullName", "phone", "problem", "createdAt"].includes(
      req.query.sortBy,
    )
      ? req.query.sortBy
      : "createdAt";
    const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;

    const filter = search
      ? {
          $or: [
            { fullName: { $regex: search, $options: "i" } },
            { phone: { $regex: search, $options: "i" } },
            { problem: { $regex: search, $options: "i" } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      Request.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Request.countDocuments(filter),
    ]);

    return res.json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (error) {
    console.error("Get requests error:", error);
    return res.status(500).json({ message: "Не удалось загрузить заявки." });
  }
});

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, "public", "404.html"));
});

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});
