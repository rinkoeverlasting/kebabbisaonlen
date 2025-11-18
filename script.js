// ==================== FIREBASE IMPORTS ====================
import { 
    collection, 
    addDoc, 
    getDocs, 
    doc, 
    updateDoc, 
    deleteDoc,
    query,
    orderBy,
    onSnapshot,
    setDoc,
    getDoc
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

// ==================== GLOBAL STATE ====================
let currentPage = 'home';
let cart = [];
let isAdminLoggedIn = false;
let currentEditMenuId = null;
const ADMIN_PASSWORD = 'Eonna';

// ==================== NAVIGATION ====================
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initMobileMenu();
    loadHomePage();
    loadOrderPage();
    loadListPage();
    initAdminPage();
});

function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.getAttribute('data-page');
            navigateToPage(page);
        });
    });
}

function navigateToPage(page) {
    const pages = document.querySelectorAll('.page');
    const navLinks = document.querySelectorAll('.nav-link');
    
    pages.forEach(p => p.classList.remove('active'));
    navLinks.forEach(l => l.classList.remove('active'));
    
    document.getElementById(`${page}-page`).classList.add('active');
    document.querySelector(`[data-page="${page}"]`).classList.add('active');
    
    currentPage = page;
    
    if (page === 'home') loadHomePage();
    if (page === 'order') loadOrderPage();
    if (page === 'list') loadListPage();
}

function initMobileMenu() {
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.querySelector('.nav-menu');
    
    toggle.addEventListener('click', () => {
        menu.classList.toggle('active');
    });
    
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            menu.classList.remove('active');
        });
    });
}

// ==================== HOME PAGE ====================
async function loadHomePage() {
    await loadBackground();
    await loadMenuPreview();
    await loadReviews();
}

async function loadBackground() {
    try {
        const bgDoc = await getDoc(doc(window.db, 'settings', 'background'));
        if (bgDoc.exists()) {
            const imageData = bgDoc.data().imageData;
            document.getElementById('homeHero').style.backgroundImage = `url(${imageData})`;
            document.getElementById('homeHero').style.backgroundSize = 'cover';
            document.getElementById('homeHero').style.backgroundPosition = 'center';
        }
    } catch (error) {
        console.error('Error loading background:', error);
    }
}

async function loadMenuPreview() {
    const grid = document.getElementById('homeMenuGrid');
    try {
        const menuSnapshot = await getDocs(collection(window.db, 'menu'));
        if (menuSnapshot.empty) {
            grid.innerHTML = '<p class="loading">Belum ada menu</p>';
            return;
        }
        
        grid.innerHTML = '';
        menuSnapshot.forEach(docSnap => {
            const menu = docSnap.data();
            const card = createMenuCard(menu);
            grid.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading menu:', error);
        grid.innerHTML = '<p class="loading">Gagal memuat menu</p>';
    }
}

function createMenuCard(menu) {
    const card = document.createElement('div');
    card.className = 'menu-card';
    card.innerHTML = `
        <img src="${menu.image || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'200\' height=\'200\'%3E%3Crect fill=\'%23FF6B35\' width=\'200\' height=\'200\'/%3E%3Ctext fill=\'%23ffffff\' font-family=\'Arial\' font-size=\'20\' x=\'50%25\' y=\'50%25\' text-anchor=\'middle\' dy=\'.3em\'%3ENo Image%3C/text%3E%3C/svg%3E'}" alt="Menu item showing ${menu.name}" class="menu-image">
        <div class="menu-info">
            <h3 class="menu-name">${menu.name}</h3>
            <p class="menu-desc">${menu.description || ''}</p>
            <p class="menu-price">Rp ${menu.price.toLocaleString('id-ID')}</p>
        </div>
    `;
    return card;
}

async function loadReviews() {
    const track = document.getElementById('reviewTrack');
    try {
        const reviewSnapshot = await getDocs(collection(window.db, 'reviews'));
        if (reviewSnapshot.empty) {
            track.innerHTML = '<p class="loading">Belum ada review</p>';
            return;
        }
        
        const reviews = [];
        reviewSnapshot.forEach(docSnap => {
            reviews.push(docSnap.data());
        });
        
        // Duplicate for seamless loop
        const allReviews = [...reviews, ...reviews];
        
        track.innerHTML = '';
        allReviews.forEach(review => {
            const card = document.createElement('div');
            card.className = 'review-card';
            card.innerHTML = `
                <div class="review-rating">${'⭐'.repeat(review.rating)}</div>
                <p class="review-comment">${review.comment}</p>
            `;
            track.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading reviews:', error);
        track.innerHTML = '<p class="loading">Gagal memuat review</p>';
    }
}

// ==================== ORDER PAGE ====================
async function loadOrderPage() {
    const grid = document.getElementById('orderMenuGrid');
    try {
        const menuSnapshot = await getDocs(collection(window.db, 'menu'));
        if (menuSnapshot.empty) {
            grid.innerHTML = '<p class="loading">Belum ada menu</p>';
            return;
        }
        
        grid.innerHTML = '';
        menuSnapshot.forEach(docSnap => {
            const menu = { id: docSnap.id, ...docSnap.data() };
            const card = createOrderCard(menu);
            grid.appendChild(card);
        });
        
        initOrderForm();
    } catch (error) {
        console.error('Error loading order page:', error);
        grid.innerHTML = '<p class="loading">Gagal memuat menu</p>';
    }
}

function createOrderCard(menu) {
    const card = document.createElement('div');
    card.className = 'menu-card';
    card.innerHTML = `
        <img src="${menu.image || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'200\' height=\'200\'%3E%3Crect fill=\'%23FF6B35\' width=\'200\' height=\'200\'/%3E%3Ctext fill=\'%23ffffff\' font-family=\'Arial\' font-size=\'20\' x=\'50%25\' y=\'50%25\' text-anchor=\'middle\' dy=\'.3em\'%3ENo Image%3C/text%3E%3C/svg%3E'}" alt="Order option for ${menu.name}" class="menu-image">
        <div class="menu-info">
            <h3 class="menu-name">${menu.name}</h3>
            <p class="menu-desc">${menu.description || ''}</p>
            <p class="menu-price">Rp ${menu.price.toLocaleString('id-ID')}</p>
            <div class="order-controls">
                <div class="qty-control">
                    <button class="qty-btn" data-action="decrease" data-id="${menu.id}">-</button>
                    <input type="number" class="qty-input" value="0" min="0" data-id="${menu.id}">
                    <button class="qty-btn" data-action="increase" data-id="${menu.id}">+</button>
                </div>
            </div>
        </div>
    `;
    
    card.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => handleQuantityChange(btn.dataset.action, btn.dataset.id, menu));
    });
    
    card.querySelector('.qty-input').addEventListener('change', (e) => {
        const qty = parseInt(e.target.value) || 0;
        updateCartItem(menu.id, qty, menu);
    });
    
    return card;
}

function handleQuantityChange(action, menuId, menu) {
    const input = document.querySelector(`.qty-input[data-id="${menuId}"]`);
    let qty = parseInt(input.value) || 0;
    
    if (action === 'increase') qty++;
    if (action === 'decrease' && qty > 0) qty--;
    
    input.value = qty;
    updateCartItem(menuId, qty, menu);
}

function updateCartItem(menuId, qty, menu) {
    const existingIndex = cart.findIndex(item => item.id === menuId);
    
    if (qty === 0) {
        if (existingIndex !== -1) cart.splice(existingIndex, 1);
    } else {
        if (existingIndex !== -1) {
            cart[existingIndex].qty = qty;
        } else {
            cart.push({ id: menuId, name: menu.name, price: menu.price, qty });
        }
    }
    
    updateCartDisplay();
}

function updateCartDisplay() {
    const cartSection = document.getElementById('cartSection');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartSection.style.display = 'none';
        return;
    }
    
    cartSection.style.display = 'block';
    
    cartItems.innerHTML = '';
    let total = 0;
    
    cart.forEach(item => {
        const itemTotal = item.price * item.qty;
        total += itemTotal;
        
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <span>${item.name} x ${item.qty}</span>
            <span>Rp ${itemTotal.toLocaleString('id-ID')}</span>
        `;
        cartItems.appendChild(div);
    });
    
    cartTotal.textContent = `Rp ${total.toLocaleString('id-ID')}`;
}

function initOrderForm() {
    const form = document.getElementById('orderForm');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (cart.length === 0) {
            alert('Keranjang masih kosong!');
            return;
        }
        
        const buyerName = document.getElementById('buyerName').value.trim();
        const buyerAddress = document.getElementById('buyerAddress').value.trim();
        const orderNotes = document.getElementById('orderNotes').value.trim();
        
        if (!buyerName) {
            alert('Nama pembeli harus diisi!');
            return;
        }
        
        const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        
        try {
            await addDoc(collection(window.db, 'orders'), {
                items: cart,
                total,
                buyerName,
                buyerAddress,
                notes: orderNotes,
                status: 'dicatat',
                timestamp: new Date().toISOString()
            });
            
            alert('Pesanan berhasil dikirim!');
            
            // Reset
            cart = [];
            form.reset();
            document.getElementById('buyerAddress').value = 'SMAK Frateran Surabaya';
            document.querySelectorAll('.qty-input').forEach(input => input.value = 0);
            updateCartDisplay();
            
        } catch (error) {
            console.error('Error submitting order:', error);
            alert('Gagal mengirim pesanan. Silakan coba lagi.');
        }
    });
}

// ==================== LIST PAGE ====================
async function loadListPage() {
    const orderList = document.getElementById('orderList');
    
    try {
        const q = query(collection(window.db, 'orders'), orderBy('timestamp', 'desc'));
        
        onSnapshot(q, (snapshot) => {
            if (snapshot.empty) {
                orderList.innerHTML = '<p class="loading">Belum ada pesanan</p>';
                return;
            }
            
            orderList.innerHTML = '';
            snapshot.forEach(docSnap => {
                const order = { id: docSnap.id, ...docSnap.data() };
                const card = createOrderListCard(order);
                orderList.appendChild(card);
            });
        });
    } catch (error) {
        console.error('Error loading order list:', error);
        orderList.innerHTML = '<p class="loading">Gagal memuat pesanan</p>';
    }
}

function createOrderListCard(order) {
    const card = document.createElement('div');
    card.className = 'order-card';
    
    const date = new Date(order.timestamp);
    const formattedDate = date.toLocaleDateString('id-ID', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    let itemsHTML = '';
    order.items.forEach(item => {
        itemsHTML += `
            <div class="order-item">
                <span>${item.name} x ${item.qty}</span>
                <span>Rp ${(item.price * item.qty).toLocaleString('id-ID')}</span>
            </div>
        `;
    });
    
    let reviewHTML = '';
    if (order.status === 'sudah-dibayar' && !order.reviewSubmitted) {
        reviewHTML = `
            <div class="review-form">
                <h4>Beri Review</h4>
                <div class="rating-input" data-order-id="${order.id}">
                    ${[1,2,3,4,5].map(i => `<button class="star-btn" data-rating="${i}">☆</button>`).join('')}
                </div>
                <textarea id="reviewComment-${order.id}" placeholder="Tulis komentar..." rows="2"></textarea>
                <button class="btn-submit" onclick="submitReview('${order.id}')">Kirim Review</button>
            </div>
        `;
    }
    
    card.innerHTML = `
        <div class="order-header">
            <div>
                <strong>${order.buyerName}</strong><br>
                <small>${formattedDate}</small>
            </div>
            <span class="order-status status-${order.status}">${order.status.replace('-', ' ').toUpperCase()}</span>
        </div>
        <div class="order-items">${itemsHTML}</div>
        <p><strong>Total:</strong> Rp ${order.total.toLocaleString('id-ID')}</p>
        ${order.notes ? `<p><strong>Catatan:</strong> ${order.notes}</p>` : ''}
        ${reviewHTML}
    `;
    
    if (reviewHTML) {
        card.querySelectorAll('.star-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const rating = parseInt(btn.dataset.rating);
                const container = btn.parentElement;
                container.querySelectorAll('.star-btn').forEach((star, idx) => {
                    star.textContent = idx < rating ? '★' : '☆';
                });
                container.dataset.selectedRating = rating;
            });
        });
    }
    
    return card;
}

window.submitReview = async function(orderId) {
    const ratingContainer = document.querySelector(`.rating-input[data-order-id="${orderId}"]`);
    const rating = parseInt(ratingContainer.dataset.selectedRating || 0);
    const comment = document.getElementById(`reviewComment-${orderId}`).value.trim();
    
    if (rating === 0) {
        alert('Pilih rating terlebih dahulu!');
        return;
    }
    
    if (!comment) {
        alert('Tulis komentar terlebih dahulu!');
        return;
    }
    
    try {
        await addDoc(collection(window.db, 'reviews'), {
            orderId,
            rating,
            comment,
            timestamp: new Date().toISOString()
        });
        
        await updateDoc(doc(window.db, 'orders', orderId), {
            reviewSubmitted: true
        });
        
        alert('Review berhasil dikirim!');
        loadListPage();
        loadHomePage();
    } catch (error) {
        console.error('Error submitting review:', error);
        alert('Gagal mengirim review.');
    }
};

// ==================== ADMIN PAGE ====================
function initAdminPage() {
    document.getElementById('adminLoginBtn').addEventListener('click', handleAdminLogin);
    document.getElementById('adminLogout').addEventListener('click', handleAdminLogout);
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
            
            if (btn.dataset.tab === 'orders') loadAdminOrders();
            if (btn.dataset.tab === 'menu') loadAdminMenu();
            if (btn.dataset.tab === 'stats') loadStats();
            if (btn.dataset.tab === 'reviews') loadAdminReviews();
        });
    });
    
    document.getElementById('addMenuBtn').addEventListener('click', showMenuForm);
    document.getElementById('cancelMenuBtn').addEventListener('click', hideMenuForm);
    document.getElementById('saveMenuBtn').addEventListener('click', saveMenu);
    document.getElementById('clearOrders').addEventListener('click', clearOrders);
    document.getElementById('saveBgBtn').addEventListener('click', saveBackground);
    
    document.getElementById('menuImage').addEventListener('change', previewMenuImage);
    document.getElementById('bgImage').addEventListener('change', previewBgImage);
}

function handleAdminLogin() {
    const password = document.getElementById('adminPassword').value;
    if (password === ADMIN_PASSWORD) {
        isAdminLoggedIn = true;
        document.getElementById('adminLogin').style.display = 'none';
        document.getElementById('adminDashboard').style.display = 'block';
        loadAdminOrders();
    } else {
        document.getElementById('loginError').style.display = 'block';
    }
}

function handleAdminLogout() {
    isAdminLoggedIn = false;
    document.getElementById('adminLogin').style.display = 'block';
    document.getElementById('adminDashboard').style.display = 'none';
    document.getElementById('adminPassword').value = '';
    document.getElementById('loginError').style.display = 'none';
}

async function loadAdminOrders() {
    const list = document.getElementById('adminOrderList');
    
    try {
        const q = query(collection(window.db, 'orders'), orderBy('timestamp', 'desc'));
        const snapshot = await getDocs(q);
        
        if (snapshot.empty) {
            list.innerHTML = '<p class="loading">Belum ada pesanan</p>';
            return;
        }
        
        list.innerHTML = '';
        snapshot.forEach(docSnap => {
            const order = { id: docSnap.id, ...docSnap.data() };
            const card = createAdminOrderCard(order);
            list.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading admin orders:', error);
    }
}

function createAdminOrderCard(order) {
    const card = document.createElement('div');
    card.className = 'admin-order-card';
    
    const date = new Date(order.timestamp);
    const formattedDate = date.toLocaleDateString('id-ID', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    let itemsHTML = '';
    order.items.forEach(item => {
        itemsHTML += `<div>${item.name} x ${item.qty}</div>`;
    });
    
    card.innerHTML = `
        <div style="flex: 1;">
            <h3>${order.buyerName}</h3>
            <p><small>${formattedDate}</small></p>
            <p><strong>Alamat:</strong> ${order.buyerAddress}</p>
            <div>${itemsHTML}</div>
            ${order.notes ? `<p><strong>Catatan:</strong> ${order.notes}</p>` : ''}
            <p><strong>Total:</strong> Rp ${order.total.toLocaleString('id-ID')}</p>
        </div>
        <div>
            <select class="status-select" data-order-id="${order.id}">
                <option value="dicatat" ${order.status === 'dicatat' ? 'selected' : ''}>Dicatat</option>
                <option value="dibuat" ${order.status === 'dibuat' ? 'selected' : ''}>Dibuat</option>
                <option value="sudah-dibayar" ${order.status === 'sudah-dibayar' ? 'selected' : ''}>Sudah Dibayar</option>
            </select>
            <button class="btn-delete" onclick="deleteOrder('${order.id}')">Hapus</button>
        </div>
    `;
    
    card.querySelector('.status-select').addEventListener('change', async (e) => {
        try {
            await updateDoc(doc(window.db, 'orders', order.id), {
                status: e.target.value
            });
            alert('Status berhasil diubah!');
            loadAdminOrders();
        } catch (error) {
            console.error('Error updating status:', error);
        }
    });
    
    return card;
}

window.deleteOrder = async function(orderId) {
    if (!confirm('Hapus pesanan ini?')) return;
    
    try {
        await deleteDoc(doc(window.db, 'orders', orderId));
        alert('Pesanan berhasil dihapus!');
        loadAdminOrders();
    } catch (error) {
        console.error('Error deleting order:', error);
    }
};

async function clearOrders() {
    if (!confirm('Hapus semua riwayat pesanan?')) return;
    
    try {
        const snapshot = await getDocs(collection(window.db, 'orders'));
        const deletePromises = [];
        snapshot.forEach(docSnap => {
            deletePromises.push(deleteDoc(doc(window.db, 'orders', docSnap.id)));
        });
        await Promise.all(deletePromises);
        alert('Semua pesanan berhasil dihapus!');
        loadAdminOrders();
    } catch (error) {
        console.error('Error clearing orders:', error);
    }
}

async function loadAdminMenu() {
    const list = document.getElementById('adminMenuList');
    
    try {
        const snapshot = await getDocs(collection(window.db, 'menu'));
        
        if (snapshot.empty) {
            list.innerHTML = '<p class="loading">Belum ada menu</p>';
            return;
        }
        
        list.innerHTML = '';
        snapshot.forEach(docSnap => {
            const menu = { id: docSnap.id, ...docSnap.data() };
            const card = createAdminMenuCard(menu);
            list.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading admin menu:', error);
    }
}

function createAdminMenuCard(menu) {
    const card = document.createElement('div');
    card.className = 'admin-menu-card';
    
    card.innerHTML = `
        <img src="${menu.image || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'150\' height=\'150\'%3E%3Crect fill=\'%23FF6B35\' width=\'150\' height=\'150\'/%3E%3Ctext fill=\'%23ffffff\' font-family=\'Arial\' font-size=\'16\' x=\'50%25\' y=\'50%25\' text-anchor=\'middle\' dy=\'.3em\'%3ENo Image%3C/text%3E%3C/svg%3E'}" alt="Admin view of ${menu.name}" class="admin-menu-image">
        <div class="admin-menu-info">
            <h3>${menu.name}</h3>
            <p>${menu.description || ''}</p>
            <p><strong>Rp ${menu.price.toLocaleString('id-ID')}</strong></p>
        </div>
        <div class="admin-menu-actions">
            <button class="btn-edit" onclick="editMenu('${menu.id}')">Edit</button>
            <button class="btn-delete" onclick="deleteMenu('${menu.id}')">Hapus</button>
        </div>
    `;
    
    return card;
}

function showMenuForm() {
    currentEditMenuId = null;
    document.getElementById('menuFormTitle').textContent = 'Tambah Menu Baru';
    document.getElementById('menuName').value = '';
    document.getElementById('menuPrice').value = '';
    document.getElementById('menuDesc').value = '';
    document.getElementById('menuImage').value = '';
    document.getElementById('menuImagePreview').style.display = 'none';
    document.getElementById('menuForm').style.display = 'block';
}

function hideMenuForm() {
    document.getElementById('menuForm').style.display = 'none';
}

window.editMenu = async function(menuId) {
    try {
        const menuDoc = await getDoc(doc(window.db, 'menu', menuId));
        if (!menuDoc.exists()) return;
        
        const menu = menuDoc.data();
        currentEditMenuId = menuId;
        
        document.getElementById('menuFormTitle').textContent = 'Edit Menu';
        document.getElementById('menuName').value = menu.name;
        document.getElementById('menuPrice').value = menu.price;
        document.getElementById('menuDesc').value = menu.description || '';
        
        if (menu.image) {
            document.getElementById('menuImagePreview').src = menu.image;
            document.getElementById('menuImagePreview').style.display = 'block';
        }
        
        document.getElementById('menuForm').style.display = 'block';
    } catch (error) {
        console.error('Error loading menu for edit:', error);
    }
};

async function saveMenu() {
    const name = document.getElementById('menuName').value.trim();
    const price = parseInt(document.getElementById('menuPrice').value);
    const description = document.getElementById('menuDesc').value.trim();
    const imageFile = document.getElementById('menuImage').files[0];
    
    if (!name || !price) {
        alert('Nama dan harga harus diisi!');
        return;
    }
    
    try {
        let imageData = null;
        
        if (imageFile) {
            imageData = await fileToBase64(imageFile);
        } else if (currentEditMenuId) {
            const menuDoc = await getDoc(doc(window.db, 'menu', currentEditMenuId));
            imageData = menuDoc.data().image;
        }
        
        const menuData = {
            name,
            price,
            description,
            image: imageData
        };
        
        if (currentEditMenuId) {
            await updateDoc(doc(window.db, 'menu', currentEditMenuId), menuData);
            alert('Menu berhasil diupdate!');
        } else {
            await addDoc(collection(window.db, 'menu'), menuData);
            alert('Menu berhasil ditambahkan!');
        }
        
        hideMenuForm();
        loadAdminMenu();
        loadHomePage();
        loadOrderPage();
    } catch (error) {
        console.error('Error saving menu:', error);
        alert('Gagal menyimpan menu.');
    }
}

window.deleteMenu = async function(menuId) {
    if (!confirm('Hapus menu ini?')) return;
    
    try {
        await deleteDoc(doc(window.db, 'menu', menuId));
        alert('Menu berhasil dihapus!');
        loadAdminMenu();
        loadHomePage();
        loadOrderPage();
    } catch (error) {
        console.error('Error deleting menu:', error);
    }
};

function previewMenuImage(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const preview = document.getElementById('menuImagePreview');
            preview.src = event.target.result;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

function previewBgImage(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const preview = document.getElementById('bgImagePreview');
            preview.src = event.target.result;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

async function saveBackground() {
    const imageFile = document.getElementById('bgImage').files[0];
    
    if (!imageFile) {
        alert('Pilih gambar terlebih dahulu!');
        return;
    }
    
    try {
        const imageData = await fileToBase64(imageFile);
        
        await setDoc(doc(window.db, 'settings', 'background'), {
            imageData
        });
        
        alert('Background berhasil diubah!');
        loadHomePage();
    } catch (error) {
        console.error('Error saving background:', error);
        alert('Gagal menyimpan background.');
    }
}

async function loadStats() {
    try {
        const ordersSnapshot = await getDocs(collection(window.db, 'orders'));
        
        const stats = {};
        
        ordersSnapshot.forEach(docSnap => {
            const order = docSnap.data();
            order.items.forEach(item => {
                if (!stats[item.name]) {
                    stats[item.name] = 0;
                }
                stats[item.name] += item.qty;
            });
        });
        
        const sortedStats = Object.entries(stats)
            .sort((a, b) => b[1] - a[1]);
        
        if (sortedStats.length === 0) {
            document.getElementById('pieChart').innerHTML = '<p class="loading">Belum ada data penjualan</p>';
            document.getElementById('statsLegend').innerHTML = '';
            return;
        }
        
        renderPieChart(sortedStats);
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function renderPieChart(data) {
    const total = data.reduce((sum, [, qty]) => sum + qty, 0);
    const colors = ['#FF6B35', '#F7931E', '#FDC830', '#4ECDC4', '#45B7D1', '#96CEB4'];
    
    let currentAngle = 0;
    let gradientParts = [];
    
    data.forEach(([name, qty], index) => {
        const percentage = (qty / total) * 100;
        const angle = (qty / total) * 360;
        
        const color = colors[index % colors.length];
        gradientParts.push(`${color} ${currentAngle}deg ${currentAngle + angle}deg`);
        currentAngle += angle;
    });
    
    const pieChart = document.getElementById('pieChart');
    pieChart.style.background = `conic-gradient(${gradientParts.join(', ')})`;
    
    const legend = document.getElementById('statsLegend');
    legend.innerHTML = '';
    
    data.forEach(([name, qty], index) => {
        const percentage = ((qty / total) * 100).toFixed(1);
        const div = document.createElement('div');
        div.className = 'legend-item';
        div.innerHTML = `
            <div class="legend-color" style="background: ${colors[index % colors.length]}"></div>
            <div>
                <strong>${name}</strong><br>
                ${qty} terjual (${percentage}%)
            </div>
        `;
        legend.appendChild(div);
    });
}

async function loadAdminReviews() {
    const list = document.getElementById('adminReviewList');
    
    try {
        const snapshot = await getDocs(collection(window.db, 'reviews'));
        
        if (snapshot.empty) {
            list.innerHTML = '<p class="loading">Belum ada review</p>';
            return;
        }
        
        list.innerHTML = '';
        snapshot.forEach(docSnap => {
            const review = { id: docSnap.id, ...docSnap.data() };
            const card = createAdminReviewCard(review);
            list.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading admin reviews:', error);
    }
}

function createAdminReviewCard(review) {
    const card = document.createElement('div');
    card.className = 'admin-review-card';
    
    const date = new Date(review.timestamp);
    const formattedDate = date.toLocaleDateString('id-ID');
    
    card.innerHTML = `
        <div style="flex: 1;">
            <div class="review-rating">${'⭐'.repeat(review.rating)}</div>
            <p>${review.comment}</p>
            <small>${formattedDate}</small>
        </div>
        <button class="btn-delete" onclick="deleteReview('${review.id}')">Hapus</button>
    `;
    
    return card;
}

window.deleteReview = async function(reviewId) {
    if (!confirm('Hapus review ini?')) return;
    
    try {
        await deleteDoc(doc(window.db, 'reviews', reviewId));
        alert('Review berhasil dihapus!');
        loadAdminReviews();
        loadHomePage();
    } catch (error) {
        console.error('Error deleting review:', error);
    }
};

// ==================== UTILITY ====================
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}