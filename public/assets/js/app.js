if (localStorage.getItem("isAdmin") !== "true") window.location.href = "/";

function logout() {
    if (confirm("Are you sure you want to log out?")) {
        localStorage.removeItem("isAdmin");
        window.location.href = "/";
    }
}

function showSection(id) {
    document
        .querySelectorAll(".panel")
        .forEach((p) => p.classList.add("hidden"));
    document.getElementById(id).classList.remove("hidden");
}

// --- PRODUCTS ---
async function loadProducts() {
    const res = await fetch("/api/products");
    const data = await res.json();
    const tbody = document.querySelector("#productsTable tbody");

    tbody.innerHTML = data
        .map(
            (p) => `
        <tr>
        <td>${p.name}</td>
        <td>${p.variants
            .map((v) => `${v.label} - ₱${v.basePrice}`)
            .join("<br>")}</td>
        <td>
            ${p.variants
                .map(
                    (v) => `
            <button onclick="editProduct('${p._id}', '${p.name}', '${v.label}', ${v.basePrice})">Edit</button>
            `
                )
                .join("")}
            <button class="delete" onclick="deleteProduct('${
                p._id
            }')">Delete</button>
        </td>
        </tr>
    `
        )
        .join("");

    const productSelect = document.getElementById("orderProduct");
    productSelect.innerHTML =
        '<option value="">Select Product</option>' +
        data
            .flatMap((p) =>
                p.variants.map(
                    (v) =>
                        `<option value="${p._id}" data-variant="${v.label}" data-price="${v.basePrice}">
            ${p.name} – ${v.label} (₱${v.basePrice})
            </option>`
                )
            )
            .join("");
}

function editProduct(id, name, label, price) {
    document.getElementById("productName").value = name;
    document.getElementById("variantLabel").value = label;
    document.getElementById("variantPrice").value = price;
    document.getElementById("productForm").dataset.editing = id;
}

document.getElementById("productForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("productName").value;
    const label = document.getElementById("variantLabel").value;
    const price = parseFloat(document.getElementById("variantPrice").value);
    const editingId = e.target.dataset.editing;

    if (editingId) {
        await fetch(`/api/products/${editingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, label, basePrice: price }),
        });
        delete e.target.dataset.editing;
    } else {
        await fetch("/api/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name,
                variants: [{ label, basePrice: price }],
            }),
        });
    }

    loadProducts();
    e.target.reset();
});

async function deleteProduct(id) {
    if (!confirm("Delete this product?")) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    loadProducts();
}

// --- ZONES ---
async function loadZones() {
    const res = await fetch("/api/zones");
    const data = await res.json();
    const tbody = document.querySelector("#zonesTable tbody");

    tbody.innerHTML = data
        .map(
            (z) => `
        <tr>
        <td>${z.name}</td>
        <td>₱${z.priceAdjustment}</td>
        <td>
            <button onclick="editZone('${z._id}', '${z.name}', ${z.priceAdjustment})">Edit</button>
            <button class="delete" onclick="deleteZone('${z._id}')">Delete</button>
        </td>
        </tr>
    `
        )
        .join("");

    const zoneSelect = document.getElementById("custZone");
    zoneSelect.innerHTML =
        '<option value="">Select Zone</option>' +
        data
            .map(
                (z) =>
                    `<option value="${z._id}">${z.name} (+₱${z.priceAdjustment})</option>`
            )
            .join("");
}

function editZone(id, name, adjustment) {
    document.getElementById("zoneName").value = name;
    document.getElementById("zoneAdjustment").value = adjustment;
    document.getElementById("zoneForm").dataset.editing = id;
}

document.getElementById("zoneForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("zoneName").value;
    const adj = parseFloat(document.getElementById("zoneAdjustment").value);
    const editingId = e.target.dataset.editing;

    if (editingId) {
        await fetch(`/api/zones/${editingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, priceAdjustment: adj }),
        });
        delete e.target.dataset.editing;
    } else {
        await fetch("/api/zones", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, priceAdjustment: adj }),
        });
    }

    loadZones();
    e.target.reset();
});

async function deleteZone(id) {
    if (!confirm("Delete this zone?")) return;
    await fetch(`/api/zones/${id}`, { method: "DELETE" });
    loadZones();
}

// --- CUSTOMERS ---
async function loadCustomers() {
    const res = await fetch("/api/customers");
    const data = await res.json();
    const tbody = document.querySelector("#customersTable tbody");

    tbody.innerHTML = data.length
        ? data
              .map(
                  (c) => `
        <tr>
        <td>${c.name}</td>
        <td>${c.phone}</td>
        <td>${c.address}</td>
        <td>${c.zoneName || c.zoneId}</td>
        <td>
            <button onclick="editCustomer('${c._id}', '${c.name}', '${
                      c.phone
                  }', '${c.address}', '${c.zoneId}')">Edit</button>
            <button class="delete" onclick="deleteCustomer('${
                c._id
            }')">Delete</button>
        </td>
        </tr>
    `
              )
              .join("")
        : `<tr><td colspan="5">No customers found</td></tr>`;

    const orderCustomerSelect = document.getElementById("orderCustomer");
    orderCustomerSelect.innerHTML =
        '<option value="">Select Customer</option>' +
        data
            .map(
                (c) =>
                    `<option value="${c._id}">${c.name} (${c.phone})</option>`
            )
            .join("");
}

function editCustomer(id, name, phone, address, zoneId) {
    document.getElementById("custName").value = name;
    document.getElementById("custPhone").value = phone;
    document.getElementById("custAddress").value = address;
    document.getElementById("custZone").value = zoneId;
    document.getElementById("customerForm").dataset.editing = id;
}

document
    .getElementById("customerForm")
    .addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("custName").value.trim();
        const phone = document.getElementById("custPhone").value.trim();
        const address = document.getElementById("custAddress").value.trim();
        const zoneId = document.getElementById("custZone").value;
        const editingId = e.target.dataset.editing;

        if (editingId) {
            await fetch(`/api/customers/${editingId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, phone, address, zoneId }),
            });
            delete e.target.dataset.editing;
        } else {
            await fetch("/api/customers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, phone, address, zoneId }),
            });
        }

        await loadCustomers();
        e.target.reset();
    });

async function deleteCustomer(id) {
    if (!confirm("Delete this customer?")) return;
    await fetch(`/api/customers/${id}`, { method: "DELETE" });
    await loadCustomers();
}

// --- ORDERS ---
// --- ORDERS ---
let pendingOrderItems = [];
let editingOrderId = null;

function addItemToOrder() {
    const productSelect = document.getElementById("orderProduct");
    const productId = productSelect.value;
    const variantLabel = productSelect.selectedOptions[0].dataset.variant;
    const unitBasePrice = parseFloat(
        productSelect.selectedOptions[0].dataset.price
    );
    const quantity = parseInt(document.getElementById("orderQty").value);

    if (!productId || !variantLabel || !quantity || quantity < 1) return;

    pendingOrderItems.push({
        productId,
        variantLabel,
        quantity,
        unitBasePrice,
    });
    renderOrderItems();
    document.getElementById("orderQty").value = 1;
}

function renderOrderItems() {
    const list = document.getElementById("orderItemsList");
    list.innerHTML = pendingOrderItems
        .map(
            (item, index) => `
            <li>
            ${item.variantLabel} x${item.quantity} – ₱${
                item.unitBasePrice * item.quantity
            }
            <button onclick="removeOrderItem(${index})" class="btn-remove">Remove</button>
            </li>`
        )
        .join("");
}

function removeOrderItem(index) {
    pendingOrderItems.splice(index, 1);
    renderOrderItems();
}

document
    .getElementById("orderForm")
    .addEventListener("submit", async function (e) {
        e.preventDefault();
        const customerId = document.getElementById("orderCustomer").value;

        if (!pendingOrderItems.length) {
            alert("Add at least one item to the order.");
            return;
        }

        const payload = {
            customerId,
            items: pendingOrderItems,
        };

        if (editingOrderId) {
            await fetch(`/api/orders/${editingOrderId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            editingOrderId = null;
        } else {
            await fetch("/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
        }

        pendingOrderItems = [];
        renderOrderItems();
        loadOrders();
        e.target.reset();
    });

async function loadOrders() {
    const [ordersRes, productsRes] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/products"),
    ]);

    const orders = await ordersRes.json();
    const products = await productsRes.json();
    const tbody = document.querySelector("#ordersTable tbody");

    tbody.innerHTML = orders
        .map((o) => {
            // Match productId to product name
            const itemsHtml = (o.items || [])
                .map((it) => {
                    const product = products.find(
                        (p) => p._id === it.productId
                    );
                    const name =
                        product?.name || it.productName || it.productId;
                    return `${name} – ${it.variantLabel} x${it.quantity}`;
                })
                .join("<br>");

            // Format order date
            const orderDate = o.createdAt
                ? new Date(o.createdAt).toLocaleString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                  })
                : "";

            // Format delivered date
            const deliveredDate = o.deliveredAt
                ? new Date(o.deliveredAt).toLocaleString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                  })
                : "";

            // Combine status with both dates
            const statusHtml = `
            ${o.status}
            <br><small>Ordered: ${orderDate}</small>
            ${
                deliveredDate
                    ? `<br><small>Delivered: ${deliveredDate}</small>`
                    : ""
            }
        `;

            // Conditionally render Mark Delivered button
            const markDeliveredBtn =
                o.status !== "DELIVERED"
                    ? `<button onclick="updateOrderStatus('${o._id}', 'DELIVERED')" class="btn-deliver">Mark Delivered</button>`
                    : "";

            return `
            <tr>
                <td>
                ${o.customerName || ""}
                ${o.zoneName ? `<br><small>${o.zoneName}</small>` : ""}
                ${
                    o.customerPhone
                        ? `<br><small>${o.customerPhone}</small>`
                        : ""
                }
                </td>
                <td>${itemsHtml}</td>
                <td>₱${o.total}</td>
                <td>${statusHtml}</td>
                <td>
                <button onclick="editOrder('${o._id}')">Edit</button>
                ${markDeliveredBtn}
                <button onclick="deleteOrder('${
                    o._id
                }')" class="btn-remove">Remove</button>
                </td>
            </tr>
        `;
        })
        .join("");
}

async function editOrder(id) {
    const res = await fetch(`/api/orders/${id}`);
    const order = await res.json();

    const productRes = await fetch("/api/products");
    const products = await productRes.json();

    document.getElementById("orderCustomer").value = order.customerId;

    pendingOrderItems = order.items.map((it) => {
        const product = products.find((p) => p._id === it.productId);
        return {
            productId: it.productId,
            variantLabel: it.variantLabel,
            quantity: it.quantity,
            unitBasePrice: it.unitBasePrice,
            productName: product?.name || it.productId, // ✅ fallback if not found
        };
    });

    editingOrderId = id;

    await loadProducts();
    renderOrderItems();
    showSection("orders");
}

async function updateOrderStatus(id, status) {
    if (!confirm("Mark this order as delivered?")) return;
    await fetch(`/api/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
    });
    loadOrders();
}

async function deleteOrder(id) {
    if (!confirm("Delete this order?")) return;
    try {
        const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to delete order");
        await loadOrders();
    } catch (err) {
        console.error("Error deleting order:", err);
    }
}
// --- INITIAL LOAD ---
loadProducts();
loadZones();
loadCustomers();
loadOrders();
