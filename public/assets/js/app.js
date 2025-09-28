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
          <td><button class="delete" onclick="deleteProduct('${
              p._id
          }')">Delete</button></td>
        </tr>
      `
        )
        .join("");

    // Populate product dropdown for orders (product + variant together)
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

document.getElementById("productForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("productName").value;
    const label = document.getElementById("variantLabel").value;
    const price = parseFloat(document.getElementById("variantPrice").value);

    await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name,
            variants: [{ label, basePrice: price }],
        }),
    });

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
          <td><button class="delete" onclick="deleteZone('${z._id}')">Delete</button></td>
        </tr>
      `
        )
        .join("");

    // Populate zone dropdown for customers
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

document.getElementById("zoneForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("zoneName").value;
    const adj = parseFloat(document.getElementById("zoneAdjustment").value);
    await fetch("/api/zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, priceAdjustment: adj }),
    });
    loadZones();
    e.target.reset();
});

async function deleteZone(id) {
    if (!confirm("Delete this zone?")) return;
    await fetch(`/api/zones/${id}`, { method: "DELETE" });
    loadZones();
}

// --- ORDERS ---
document.getElementById("orderForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const customerId = document.getElementById("orderCustomer").value;
    const productSelect = document.getElementById("orderProduct");
    const productId = productSelect.value;
    const variantLabel = productSelect.selectedOptions[0].dataset.variant;
    const unitBasePrice = parseFloat(
        productSelect.selectedOptions[0].dataset.price
    );
    const quantity = parseInt(document.getElementById("orderQty").value);

    const items = [{ productId, variantLabel, quantity, unitBasePrice }];

    await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, items }),
    });

    loadOrders();
    e.target.reset();
});

async function loadOrders() {
    const res = await fetch("/api/orders");
    const data = await res.json();
    const tbody = document.querySelector("#ordersTable tbody");

    tbody.innerHTML = data
        .map((o) => {
            const itemsHtml = (o.items || [])
                .map(
                    (it) =>
                        `${it.productName || it.productId} – ${
                            it.variantLabel
                        } x${it.quantity}`
                )
                .join("<br>");

            return `
    <tr>
        <td>${o.customerName || ""}</td>
        <td>${itemsHtml}</td>
        <td>₱${o.total}</td>
        <td>${o.status}</td>
        <td>
        <button onclick="updateOrderStatus('${
            o._id
        }', 'DELIVERED')" class="btn-deliver">
            Mark Delivered
        </button>
        <button onclick="deleteOrder('${o._id}')" class="btn-remove">
            Remove
        </button>
        </td>
    </tr>
`;
        })
        .join("");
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
// --- CUSTOMERS ---
async function loadCustomers() {
    try {
        const res = await fetch("/api/customers");
        if (!res.ok) throw new Error("Failed to fetch customers");
        const data = await res.json();

        const tbody = document.querySelector("#customersTable tbody");
        if (!tbody) return;

        if (!data || !data.length) {
            tbody.innerHTML = `<tr><td colspan="5">No customers found</td></tr>`;
        } else {
            tbody.innerHTML = data
                .map(
                    (c) => `
        <tr>
          <td>${c.name || ""}</td>
          <td>${c.phone || ""}</td>
          <td>${c.address || ""}</td>
          <td>${c.zoneName || c.zoneId || ""}</td>
          <td>
            <button class="delete" onclick="deleteCustomer('${c._id}')">
              Delete
            </button>
          </td>
        </tr>
      `
                )
                .join("");
        }

        // Populate customer dropdown in Orders form
        const orderCustomerSelect = document.getElementById("orderCustomer");
        if (orderCustomerSelect) {
            orderCustomerSelect.innerHTML =
                '<option value="">Select Customer</option>' +
                data
                    .map(
                        (c) =>
                            `<option value="${c._id}">${c.name} (${c.phone})</option>`
                    )
                    .join("");
        }
    } catch (err) {
        console.error("Error loading customers:", err);
    }
}

document
    .getElementById("customerForm")
    .addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const name = document.getElementById("custName").value.trim();
            const phone = document.getElementById("custPhone").value.trim();
            const address = document.getElementById("custAddress").value.trim();
            const zoneId = document.getElementById("custZone").value;

            const res = await fetch("/api/customers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, phone, address, zoneId }),
            });

            if (!res.ok) throw new Error("Failed to add customer");

            await loadCustomers();
            e.target.reset();
        } catch (err) {
            console.error("Error adding customer:", err);
        }
    });

async function deleteCustomer(id) {
    if (!confirm("Delete this customer?")) return;
    try {
        const res = await fetch(`/api/customers/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to delete customer");
        await loadCustomers();
    } catch (err) {
        console.error("Error deleting customer:", err);
    }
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

// Initial load
loadProducts();
loadZones();
loadCustomers();
loadOrders();
