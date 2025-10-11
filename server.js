// server.js
const express = require("express");
const path = require("path");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
app.use(express.json());

// --- CONFIG ---
const MONGO_URI = "mongodb://127.0.0.1:27017"; // local Mongo
const DB_NAME = "hydrateup";
const ADMIN_EMAIL = "admin@example.com";
const ADMIN_PASSWORD = "123456";

let db;

// --- STATIC FRONTEND ---
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// --- API ROUTES ---

// Simple admin login
app.post("/api/admin/login", (req, res) => {
    const { email, password } = req.body;
    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
        return res.json({ success: true, message: "Logged in as admin" });
    }
    res.status(401).json({ success: false, message: "Invalid credentials" });
});

// --- PRODUCTS ---
app.get("/api/products", async (req, res) => {
    const products = await db
        .collection("products")
        .find({ isActive: true })
        .toArray();
    res.json(products);
});

app.post("/api/products", async (req, res) => {
    const result = await db
        .collection("products")
        .insertOne({ ...req.body, isActive: true });
    res.status(201).json(result);
});

app.patch("/api/products/:id", async (req, res) => {
    const result = await db
        .collection("products")
        .findOneAndUpdate(
            { _id: new ObjectId(req.params.id) },
            { $set: req.body },
            { returnDocument: "after" }
        );
    res.json(result.value);
});

// --- ZONES ---
app.get("/api/zones", async (req, res) => {
    const zones = await db
        .collection("zones")
        .find({ isActive: true })
        .toArray();
    res.json(zones);
});

app.post("/api/zones", async (req, res) => {
    const result = await db
        .collection("zones")
        .insertOne({ ...req.body, isActive: true });
    res.status(201).json(result);
});

// --- ORDERS ---
app.get("/api/orders", async (req, res) => {
    const orders = await db
        .collection("orders")
        .find()
        .sort({ createdAt: -1 })
        .toArray();

    // Convert ObjectId to string
    const cleanOrders = orders.map((o) => ({
        ...o,
        _id: o._id.toString(),
    }));

    res.json(cleanOrders);
});
app.post("/api/orders", async (req, res) => {
    const { customerId, items } = req.body;

    // Fetch the customer
    const customer = await db
        .collection("customers")
        .findOne({ _id: new ObjectId(customerId) });

    // Fetch the zone name
    let zoneName = "Unknown Zone";
    if (customer?.zoneId) {
        const zone = await db
            .collection("zones")
            .findOne({ _id: customer.zoneId });
        if (zone) zoneName = zone.name;
    }

    // Fetch product names
    const productIds = items.map((i) => new ObjectId(i.productId));
    const products = await db
        .collection("products")
        .find({ _id: { $in: productIds } })
        .toArray();

    const itemsWithNames = items.map((i) => {
        const product = products.find((p) => p._id.toString() === i.productId);
        return {
            ...i,
            productName: product ? product.name : "Unknown Product",
        };
    });

    const total = itemsWithNames.reduce(
        (sum, i) => sum + i.unitBasePrice * i.quantity,
        0
    );

    const order = {
        customerId: new ObjectId(customerId),
        customerName: customer ? customer.name : "Unknown Customer",
        customerPhone: customer ? customer.phone : "Unknown Phone", // ✅ add phone
        zoneName, // ✅ add zone
        items: itemsWithNames,
        total,
        status: "PENDING",
        createdAt: new Date(),
    };

    const result = await db.collection("orders").insertOne(order);
    res.status(201).json(result);
});

// --- Update order status (Mark Delivered, etc.)
app.patch("/api/orders/:id/status", async (req, res) => {
    try {
        const { status } = req.body;
        const update = { status };

        if (status === "DELIVERED") {
            update.deliveredAt = new Date(); // ✅ add delivered timestamp
        }

        const result = await db
            .collection("orders")
            .findOneAndUpdate(
                { _id: new ObjectId(req.params.id) },
                { $set: update },
                { returnDocument: "after" }
            );

        if (!result.value) {
            return res.status(404).json({ message: "Order not found" });
        }

        res.json(result.value);
    } catch (err) {
        console.error("Error updating order status:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// --- Delete order ---
app.delete("/api/orders/:id", async (req, res) => {
    try {
        const result = await db
            .collection("orders")
            .deleteOne({ _id: new ObjectId(req.params.id) });
        if (result.deletedCount === 0) {
            return res.status(404).json({ message: "Order not found" });
        }
        res.status(204).end();
    } catch (err) {
        console.error("Error deleting order:", err);
        res.status(500).json({ message: "Error deleting order" });
    }
});

// --- Get single order ---
app.get("/api/orders/:id", async (req, res) => {
    try {
        const order = await db
            .collection("orders")
            .findOne({ _id: new ObjectId(req.params.id) });
        if (!order) return res.status(404).json({ message: "Order not found" });

        res.json({ ...order, _id: order._id.toString() });
    } catch (err) {
        console.error("Error fetching order:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// --- Edit order ---
app.patch("/api/orders/:id", async (req, res) => {
    try {
        const { customerId, items } = req.body;

        const total = items.reduce(
            (sum, item) => sum + item.unitBasePrice * item.quantity,
            0
        );

        const customer = await db
            .collection("customers")
            .findOne({ _id: new ObjectId(customerId) });

        const update = {
            customerId: new ObjectId(customerId),
            customerName: customer?.name || "Unknown",
            items,
            total,
        };

        const result = await db
            .collection("orders")
            .findOneAndUpdate(
                { _id: new ObjectId(req.params.id) },
                { $set: update },
                { returnDocument: "after" }
            );

        if (!result.value)
            return res.status(404).json({ message: "Order not found" });

        res.json(result.value);
    } catch (err) {
        console.error("Error updating order:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// --- CUSTOMERS ---
app.get("/api/customers", async (req, res) => {
    try {
        const customers = await db
            .collection("customers")
            .aggregate([
                {
                    $lookup: {
                        from: "zones",
                        localField: "zoneId",
                        foreignField: "_id",
                        as: "zone",
                    },
                },
                {
                    $unwind: {
                        path: "$zone",
                        preserveNullAndEmptyArrays: true,
                    },
                },
                { $addFields: { zoneName: "$zone.name" } },
            ])
            .toArray();

        res.json(customers);
    } catch (err) {
        console.error("Error fetching customers:", err);
        res.status(500).json({ message: "Error fetching customers" });
    }
});

app.post("/api/customers", async (req, res) => {
    try {
        const { name, phone, address, zoneId } = req.body;
        if (!name || !phone || !address || !zoneId) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const result = await db.collection("customers").insertOne({
            name,
            phone,
            address,
            zoneId: new ObjectId(zoneId),
            createdAt: new Date(),
        });

        res.status(201).json(result);
    } catch (err) {
        console.error("Error adding customer:", err);
        res.status(500).json({ message: "Error adding customer" });
    }
});

app.delete("/api/customers/:id", async (req, res) => {
    try {
        await db
            .collection("customers")
            .deleteOne({ _id: new ObjectId(req.params.id) });
        res.status(204).end();
    } catch (err) {
        console.error("Error deleting customer:", err);
        res.status(500).json({ message: "Error deleting customer" });
    }
});

// --- START SERVER ---
async function start() {
    const client = new MongoClient(MONGO_URI);
    await client.connect();
    db = client.db(DB_NAME);
    console.log("MongoDB connected");

    const PORT = 4000;
    app.listen(PORT, () =>
        console.log(`Server running at http://localhost:${PORT}`)
    );
}

start();
