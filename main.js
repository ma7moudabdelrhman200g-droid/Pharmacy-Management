// تهيئة البيانات
let inventory = JSON.parse(localStorage.getItem('pharmacyInventory')) || [];
let sales = JSON.parse(localStorage.getItem('pharmacySales')) || [];
let cart = [];
let currentEditingId = null;
let currentDeletingId = null;
let currentReturningItem = null;

// متغيرات الباركود
let barcodeScanner = null;
let inventoryBarcodeScanner = null;
let currentStream = null;
let currentFacingMode = 'environment';

// عناصر DOM
const showSalesBtn = document.getElementById('showSales');
const showInventoryBtn = document.getElementById('showInventory');
const showDataBtn = document.getElementById('showData');
const salesContainer = document.getElementById('salesContainer');
const inventoryContainer = document.getElementById('inventoryContainer');
const dataContainer = document.getElementById('dataContainer');
const medSelect = document.getElementById('medSelect');
const medQuantity = document.getElementById('medQuantity');
const medType = document.getElementById('medType');
const medPrice = document.getElementById('medPrice');
const medBarcode = document.getElementById('medBarcode');
const addToCartBtn = document.getElementById('addToCartBtn');
const completeSaleBtn = document.getElementById('completeSaleBtn');
const salesTableBody = document.getElementById('salesTableBody');
const cartTotal = document.getElementById('cartTotal');
const totalItems = document.getElementById('totalItems');
const totalSales = document.getElementById('totalSales');
const bestSeller = document.getElementById('bestSeller');
const inventoryName = document.getElementById('inventoryName');
const inventoryType = document.getElementById('inventoryType');
const inventoryBarcode = document.getElementById('inventoryBarcode');
const inventoryBoxes = document.getElementById('inventoryBoxes');
const stripsPerBox = document.getElementById('stripsPerBox');
const stripPrice = document.getElementById('stripPrice');
const boxPrice = document.getElementById('boxPrice');
const addInventoryBtn = document.getElementById('addInventoryBtn');
const inventorySearch = document.getElementById('inventorySearch');
const inventorySearchBtn = document.getElementById('inventorySearchBtn');
const barcodeSearch = document.getElementById('barcodeSearch');
const barcodeSearchBtn = document.getElementById('barcodeSearchBtn');
const inventoryTableBody = document.getElementById('inventoryTableBody');
const editModal = document.getElementById('editModal');
const deleteModal = document.getElementById('deleteModal');
const returnModal = document.getElementById('returnModal');
const notification = document.getElementById('notification');
const tabBtns = document.querySelectorAll('.tab-btn');
const dataViews = document.querySelectorAll('.data-view');
const inventoryDataSearch = document.getElementById('inventoryDataSearch');
const inventoryDataSearchBtn = document.getElementById('inventoryDataSearchBtn');
const inventoryBarcodeDataSearch = document.getElementById('inventoryBarcodeDataSearch');
const inventoryBarcodeDataSearchBtn = document.getElementById('inventoryBarcodeDataSearchBtn');
const salesDataSearch = document.getElementById('salesDataSearch');
const salesDataSearchBtn = document.getElementById('salesDataSearchBtn');
const salesBarcodeDataSearch = document.getElementById('salesBarcodeDataSearch');
const salesBarcodeDataSearchBtn = document.getElementById('salesBarcodeDataSearchBtn');
const inventoryDataBody = document.getElementById('inventoryDataBody');
const salesDataBody = document.getElementById('salesDataBody');

// عناصر الباركود
const startScannerBtn = document.getElementById('startScanner');
const stopScannerBtn = document.getElementById('stopScanner');
const switchCameraBtn = document.getElementById('switchCamera');
const startInventoryScannerBtn = document.getElementById('startInventoryScanner');
const stopInventoryScannerBtn = document.getElementById('stopInventoryScanner');

// التحقق من دعم الباركود
function checkBarcodeSupport() {
    if (!('BarcodeDetector' in window)) {
        console.warn('BarcodeDetector is not supported');
        showNotification('ميزة الباركود غير مدعومة في متصفحك. جرب استخدام Chrome أو Edge', 'error');
        
        // إخفاء أقسام الباركود
        document.querySelectorAll('.barcode-section').forEach(section => {
            section.innerHTML = '<p style="text-align: center; color: var(--warning); padding: 20px;">ميزة الباركود غير مدعومة في متصفحك الحالي. يرجى استخدام Chrome أو Edge</p>';
        });
        
        return false;
    }
    return true;
}

// تهيئة التطبيق
document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

function initApp() {
    // التحقق من دعم الباركود أولاً
    checkBarcodeSupport();
    
    // إضافة event listeners
    showSalesBtn.addEventListener('click', () => showSection('sales'));
    showInventoryBtn.addEventListener('click', () => showSection('inventory'));
    showDataBtn.addEventListener('click', () => showSection('data'));
    
    // أحداث واجهة البيع
    medSelect.addEventListener('change', updateMedicineDetails);
    addToCartBtn.addEventListener('click', addToCart);
    completeSaleBtn.addEventListener('click', completeSale);
    
    // أحداث واجهة الجرد
    stripsPerBox.addEventListener('input', calculateBoxPrice);
    stripPrice.addEventListener('input', calculateBoxPrice);
    addInventoryBtn.addEventListener('click', addMedicineToInventory);
    inventorySearchBtn.addEventListener('click', searchInventory);
    barcodeSearchBtn.addEventListener('click', searchByBarcode);
    
    // أحداث الباركود (فقط إذا كان مدعوم)
    if (checkBarcodeSupport()) {
        startScannerBtn.addEventListener('click', startBarcodeScanner);
        stopScannerBtn.addEventListener('click', stopBarcodeScanner);
        switchCameraBtn.addEventListener('click', switchCamera);
        startInventoryScannerBtn.addEventListener('click', startInventoryBarcodeScanner);
        stopInventoryScannerBtn.addEventListener('click', stopInventoryBarcodeScanner);
    } else {
        // إخفاء أزرار الباركود إذا غير مدعوم
        [startScannerBtn, stopScannerBtn, switchCameraBtn, startInventoryScannerBtn, stopInventoryScannerBtn].forEach(btn => {
            if (btn) btn.style.display = 'none';
        });
    }
    
    // أحداث البحث في عرض البيانات
    inventoryDataSearchBtn.addEventListener('click', searchInventoryData);
    inventoryBarcodeDataSearchBtn.addEventListener('click', searchInventoryDataByBarcode);
    salesDataSearchBtn.addEventListener('click', searchSalesData);
    salesBarcodeDataSearchBtn.addEventListener('click', searchSalesDataByBarcode);
    
    // أحداث الأزرار في الجداول
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('edit-btn')) {
            const id = e.target.getAttribute('data-id');
            openEditModal(id);
        }
        if (e.target.classList.contains('delete-btn')) {
            const id = e.target.getAttribute('data-id');
            openDeleteModal(id);
        }
        if (e.target.classList.contains('return-btn')) {
            const id = e.target.getAttribute('data-id');
            openReturnModal(id);
        }
    });
    
    // أحداث النماذج المنبثقة
    document.getElementById('confirmEditBtn').addEventListener('click', confirmEdit);
    document.getElementById('cancelEditBtn').addEventListener('click', closeModals);
    document.getElementById('confirmDeleteBtn').addEventListener('click', confirmDelete);
    document.getElementById('cancelDeleteBtn').addEventListener('click', closeModals);
    document.getElementById('confirmReturnBtn').addEventListener('click', confirmReturn);
    document.getElementById('cancelReturnBtn').addEventListener('click', closeModals);
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', closeModals);
    });
    
    // أحداث ألسنة تبويب عرض البيانات
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tab = this.getAttribute('data-tab');
            changeDataTab(tab);
        });
    });
    
    // تحميل البيانات الأولية
    loadInventoryToSelect();
    renderInventoryTable();
    updateSalesSummary();
    loadDataViews();
}

// إظهار وإخفاء الأقسام
function showSection(section) {
    salesContainer.classList.remove('active');
    inventoryContainer.classList.remove('active');
    dataContainer.classList.remove('active');
    
    showSalesBtn.classList.remove('active');
    showInventoryBtn.classList.remove('active');
    showDataBtn.classList.remove('active');
    
    // إيقاف أي ماسح باركود شغال
    stopBarcodeScanner();
    stopInventoryBarcodeScanner();
    
    if (section === 'sales') {
        salesContainer.classList.add('active');
        showSalesBtn.classList.add('active');
        loadInventoryToSelect();
    } else if (section === 'inventory') {
        inventoryContainer.classList.add('active');
        showInventoryBtn.classList.add('active');
        renderInventoryTable();
    } else if (section === 'data') {
        dataContainer.classList.add('active');
        showDataBtn.classList.add('active');
        loadDataViews();
    }
}

// ========== نظام الباركود المحسن ==========

// تشغيل ماسح الباركود في واجهة البيع
async function startBarcodeScanner() {
    try {
        // التحقق من دعم الكاميرا
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('الكاميرا غير مدعومة في هذا المتصفح');
        }

        // التحقق من دعم BarcodeDetector
        if (!('BarcodeDetector' in window)) {
            throw new Error('ماسح الباركود غير مدعوم في متصفحك');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
            video: { 
                facingMode: currentFacingMode,
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        });
        
        const video = document.getElementById('barcodeScanner');
        video.srcObject = stream;
        currentStream = stream;
        
        // تهيئة ماسح الباركود
        barcodeScanner = new BarcodeDetector({ 
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'] 
        });
        
        // بدء المسح بعد تحميل الفيديو
        video.onloadeddata = () => {
            detectBarcode(video, 'sales');
        };
        
        showNotification('تم تشغيل الماسح بنجاح', 'success');
        
    } catch (err) {
        console.error('Error starting scanner:', err);
        showNotification(`فشل في تشغيل الماسح: ${err.message}`, 'error');
    }
}

// تشغيل ماسح الباركود في واجهة الجرد
async function startInventoryBarcodeScanner() {
    try {
        // التحقق من دعم الكاميرا
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('الكاميرا غير مدعومة في هذا المتصفح');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
            video: { 
                facingMode: 'environment',
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        });
        
        const video = document.getElementById('inventoryBarcodeScanner');
        video.srcObject = stream;
        currentStream = stream;
        
        // تهيئة ماسح الباركود
        inventoryBarcodeScanner = new BarcodeDetector({ 
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'] 
        });
        
        // بدء المسح بعد تحميل الفيديو
        video.onloadeddata = () => {
            detectBarcode(video, 'inventory');
        };
        
        showNotification('تم تشغيل الماسح بنجاح', 'success');
    } catch (err) {
        console.error('Error starting scanner:', err);
        showNotification(`فشل في تشغيل الماسح: ${err.message}`, 'error');
    }
}

// كشف الباركود مع معالجة الأخطاء
async function detectBarcode(video, type) {
    try {
        if ((type === 'sales' && !barcodeScanner) || (type === 'inventory' && !inventoryBarcodeScanner)) {
            return;
        }
        
        const scanner = type === 'sales' ? barcodeScanner : inventoryBarcodeScanner;
        const barcodes = await scanner.detect(video);
        
        if (barcodes.length > 0) {
            const barcode = barcodes[0].rawValue;
            console.log('تم كشف الباركود:', barcode);
            
            if (type === 'sales') {
                handleBarcodeInSales(barcode);
            } else if (type === 'inventory') {
                handleBarcodeInInventory(barcode);
            }
            
            return; // توقف بعد كشف الباركود
        }
        
    } catch (err) {
        console.error('Barcode detection error:', err);
        // لا تعرض إشعار لكل خطأ لتجنب الإزعاج
    }
    
    // الاستمرار في المسح فقط إذا لم يتم كشف باركود
    if ((type === 'sales' && barcodeScanner) || (type === 'inventory' && inventoryBarcodeScanner)) {
        setTimeout(() => detectBarcode(video, type), 500); // تقليل السرعة
    }
}

// معالجة الباركود في واجهة البيع
function handleBarcodeInSales(barcode) {
    const medicine = inventory.find(item => item.barcode === barcode);
    if (medicine) {
        medSelect.value = medicine.id;
        updateMedicineDetails();
        showNotification(`تم التعرف على الدواء: ${medicine.name}`, 'success');
        stopBarcodeScanner();
    } else {
        showNotification('لم يتم العثور على الدواء بهذا الباركود', 'error');
    }
}

// معالجة الباركود في واجهة الجرد
function handleBarcodeInInventory(barcode) {
    inventoryBarcode.value = barcode;
    showNotification(`تم قراءة الباركود: ${barcode}`, 'success');
    stopInventoryBarcodeScanner();
}

// إيقاف ماسح الباركود في البيع
function stopBarcodeScanner() {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
    }
    
    const video = document.getElementById('barcodeScanner');
    if (video) {
        video.srcObject = null;
    }
    
    barcodeScanner = null;
}

// إيقاف ماسح الباركود في الجرد
function stopInventoryBarcodeScanner() {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
    }
    
    const video = document.getElementById('inventoryBarcodeScanner');
    if (video) {
        video.srcObject = null;
    }
    
    inventoryBarcodeScanner = null;
}

// تبديل الكاميرا
async function switchCamera() {
    currentFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment';
    stopBarcodeScanner();
    await startBarcodeScanner();
}

// ========== نظام إدارة المخزون والبيع ==========

// تحديث تفاصيل الدواء عند الاختيار
function updateMedicineDetails() {
    const selectedId = medSelect.value;
    if (!selectedId) {
        medType.value = '';
        medPrice.value = '';
        medBarcode.value = '';
        return;
    }
    
    const medicine = inventory.find(item => item.id == selectedId);
    if (medicine) {
        medType.value = medicine.type || 'غير محدد';
        medPrice.value = medicine.stripPrice;
        medBarcode.value = medicine.barcode || '';
    }
}

// إضافة دواء إلى سلة التسوق
function addToCart() {
    const medicineId = medSelect.value;
    const quantity = parseInt(medQuantity.value);
    
    if (!medicineId || !quantity || quantity <= 0) {
        showNotification('يرجى اختيار دواء وإدخال كمية صحيحة', 'error');
        return;
    }
    
    const medicine = inventory.find(item => item.id == medicineId);
    if (!medicine) {
        showNotification('الدواء غير موجود في المخزون', 'error');
        return;
    }
    
    // التحقق من توفر الكمية في المخزون
    const availableStrips = medicine.totalStrips;
    if (quantity > availableStrips) {
        showNotification(`الكمية المطلوبة غير متوفرة. المتاح: ${availableStrips} شريط`, 'error');
        return;
    }
    
    // إضافة إلى السلة
    const existingItem = cart.find(item => item.id == medicineId);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            id: medicine.id,
            name: medicine.name,
            quantity: quantity,
            price: medicine.stripPrice,
            type: medicine.type,
            barcode: medicine.barcode
        });
    }
    
    renderCartTable();
    updateCartTotal();
    medQuantity.value = '';
    showNotification('تم إضافة الدواء إلى السلة', 'success');
}

// عرض عناصر السلة في الجدول
function renderCartTable() {
    salesTableBody.innerHTML = '';
    
    cart.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.name}</td>
            <td>${item.quantity}</td>
            <td>${(item.price * item.quantity).toFixed(2)} ج.م</td>
            <td>${item.type || 'غير محدد'}</td>
            <td>${item.barcode || ''}</td>
            <td>
                <button class="action-btn return-btn" data-id="${index}">استرداد</button>
            </td>
        `;
        salesTableBody.appendChild(row);
    });
}

// تحديث إجمالي سلة التسوق
function updateCartTotal() {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.textContent = `${total.toFixed(2)} ج.م`;
}

// إتمام عملية البيع
function completeSale() {
    if (cart.length === 0) {
        showNotification('السلة فارغة. أضف أدوية أولاً', 'error');
        return;
    }
    
    // التحقق من توفر جميع الكميات في المخزون
    for (const item of cart) {
        const medicine = inventory.find(m => m.id == item.id);
        const availableStrips = medicine.totalStrips;
        
        if (item.quantity > availableStrips) {
            showNotification(`الكمية غير متوفرة للدواء: ${medicine.name}. المتاح: ${availableStrips}`, 'error');
            return;
        }
    }
    
    // تنفيذ عملية البيع
    const saleDate = new Date().toLocaleString('ar-EG');
    
    cart.forEach(item => {
        // تحديث المخزون
        const medicineIndex = inventory.findIndex(m => m.id == item.id);
        if (medicineIndex !== -1) {
            const medicine = inventory[medicineIndex];
            const stripsSold = item.quantity;
            
            // تحديث إجمالي الشرائط
            medicine.totalStrips -= stripsSold;
            
            // حساب عدد العلب الكاملة المتبقية
            medicine.boxes = Math.floor(medicine.totalStrips / medicine.stripsPerBox);
        }
        
        // إضافة إلى سجل المبيعات
        sales.push({
            id: Date.now() + Math.random(),
            medicineId: item.id,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            total: item.price * item.quantity,
            type: item.type,
            barcode: item.barcode,
            date: saleDate
        });
    });
    
    // حفظ البيانات وتحديث الواجهة
    saveData();
    cart = [];
    renderCartTable();
    updateCartTotal();
    updateSalesSummary();
    loadInventoryToSelect();
    renderInventoryTable();
    showNotification('تم إتمام عملية البيع بنجاح', 'success');
}

// تحديث إحصائيات المبيعات
function updateSalesSummary() {
    // عدد الأدوية المباعة
    const totalItemsSold = sales.reduce((sum, sale) => sum + sale.quantity, 0);
    totalItems.textContent = totalItemsSold;
    
    // إجمالي المبيعات
    const totalSalesAmount = sales.reduce((sum, sale) => sum + sale.total, 0);
    totalSales.textContent = `${totalSalesAmount.toFixed(2)} ج.م`;
    
    // أعلى مبيع
    const salesByMedicine = {};
    sales.forEach(sale => {
        if (!salesByMedicine[sale.name]) {
            salesByMedicine[sale.name] = 0;
        }
        salesByMedicine[sale.name] += sale.quantity;
    });
    
    let bestSellerName = '-';
    let maxSales = 0;
    
    for (const [name, quantity] of Object.entries(salesByMedicine)) {
        if (quantity > maxSales) {
            maxSales = quantity;
            bestSellerName = name;
        }
    }
    
    bestSeller.textContent = bestSellerName;
}

// حساب سعر العلبة بناء على سعر الشريط وعدد الشرائط
function calculateBoxPrice() {
    const strips = parseInt(stripsPerBox.value) || 0;
    const price = parseFloat(stripPrice.value) || 0;
    const total = strips * price;
    boxPrice.value = total.toFixed(2);
}

// إضافة دواء جديد إلى المخزون
function addMedicineToInventory() {
    const name = inventoryName.value.trim();
    const type = inventoryType.value.trim();
    const barcode = inventoryBarcode.value.trim();
    const boxes = parseInt(inventoryBoxes.value);
    const strips = parseInt(stripsPerBox.value);
    const stripPriceValue = parseFloat(stripPrice.value);
    
    if (!name || !type || !boxes || !strips || !stripPriceValue) {
        showNotification('يرجى ملء جميع الحقول', 'error');
        return;
    }
    
    if (boxes <= 0 || strips <= 0 || stripPriceValue <= 0) {
        showNotification('القيم يجب أن تكون أكبر من الصفر', 'error');
        return;
    }
    
    // التحقق إذا كان الدواء موجود بالفعل
    const existingIndex = inventory.findIndex(item => 
        item.name.toLowerCase() === name.toLowerCase() && 
        item.type.toLowerCase() === type.toLowerCase()
    );
    
    if (existingIndex !== -1) {
        // إذا كان الدواء موجود، نزيد الكمية فقط
        const existingMedicine = inventory[existingIndex];
        
        // التحقق من أن عدد الشرائط في العلبة ثابت
        if (existingMedicine.stripsPerBox !== strips) {
            showNotification(`عدد الشرائط في العلبة يجب أن يبقى ثابتاً: ${existingMedicine.stripsPerBox}`, 'error');
            return;
        }
        
        // زيادة إجمالي الشرائط
        existingMedicine.totalStrips += (boxes * strips);
        // تحديث عدد العلب بناء على إجمالي الشرائط
        existingMedicine.boxes = Math.floor(existingMedicine.totalStrips / existingMedicine.stripsPerBox);
        
        showNotification('تم تحديث كمية الدواء في المخزون', 'success');
    } else {
        // إذا كان دواء جديد، نضيفه إلى المخزون
        const totalStrips = boxes * strips;
        const newMedicine = {
            id: Date.now(),
            name: name,
            type: type,
            barcode: barcode,
            boxes: boxes,
            stripsPerBox: strips, // ثابت لا يتغير
            totalStrips: totalStrips, // إجمالي الشرائط المتاحة
            stripPrice: stripPriceValue,
            boxPrice: strips * stripPriceValue
        };
        
        inventory.push(newMedicine);
        showNotification('تم إضافة الدواء إلى المخزون بنجاح', 'success');
    }
    
    // حفظ البيانات وتحديث الواجهة
    saveData();
    resetInventoryForm();
    renderInventoryTable();
    loadInventoryToSelect();
}

// إعادة تعيين نموذج إضافة المخزون
function resetInventoryForm() {
    inventoryName.value = '';
    inventoryType.value = '';
    inventoryBarcode.value = '';
    inventoryBoxes.value = '';
    stripsPerBox.value = '';
    stripPrice.value = '';
    boxPrice.value = '';
}

// تحميل الأدوية في قائمة الاختيار للبيع
function loadInventoryToSelect() {
    medSelect.innerHTML = '<option value="">اختر دواء من المخزون</option>';
    
    inventory.forEach(medicine => {
        const option = document.createElement('option');
        option.value = medicine.id;
        option.textContent = `${medicine.name} - ${medicine.type} (المتاح: ${medicine.totalStrips})`;
        medSelect.appendChild(option);
    });
}

// عرض جدول المخزون
function renderInventoryTable() {
    inventoryTableBody.innerHTML = '';
    
    inventory.forEach((medicine, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${medicine.name}</td>
            <td>${medicine.type}</td>
            <td>${medicine.barcode || ''}</td>
            <td>${medicine.boxes}</td>
            <td>${medicine.stripsPerBox}</td>
            <td>${medicine.totalStrips}</td>
            <td>${medicine.boxPrice.toFixed(2)} ج.م</td>
            <td>${medicine.stripPrice.toFixed(2)} ج.م</td>
            <td>
                <button class="action-btn edit-btn" data-id="${medicine.id}">تعديل</button>
                <button class="action-btn delete-btn" data-id="${medicine.id}">حذف</button>
            </td>
        `;
        inventoryTableBody.appendChild(row);
    });
}

// البحث في المخزون
function searchInventory() {
    const query = inventorySearch.value.trim().toLowerCase();
    
    if (!query) {
        renderInventoryTable();
        return;
    }
    
    const filteredInventory = inventory.filter(medicine => 
        medicine.name.toLowerCase().includes(query) ||
        medicine.type.toLowerCase().includes(query)
    );
    
    inventoryTableBody.innerHTML = '';
    
    filteredInventory.forEach((medicine, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${medicine.name}</td>
            <td>${medicine.type}</td>
            <td>${medicine.barcode || ''}</td>
            <td>${medicine.boxes}</td>
            <td>${medicine.stripsPerBox}</td>
            <td>${medicine.totalStrips}</td>
            <td>${medicine.boxPrice.toFixed(2)} ج.م</td>
            <td>${medicine.stripPrice.toFixed(2)} ج.م</td>
            <td>
                <button class="action-btn edit-btn" data-id="${medicine.id}">تعديل</button>
                <button class="action-btn delete-btn" data-id="${medicine.id}">حذف</button>
            </td>
        `;
        inventoryTableBody.appendChild(row);
    });
}

// البحث بالباركود في المخزون
function searchByBarcode() {
    const barcode = barcodeSearch.value.trim();
    
    if (!barcode) {
        renderInventoryTable();
        return;
    }
    
    const filteredInventory = inventory.filter(medicine => 
        medicine.barcode && medicine.barcode.includes(barcode)
    );
    
    inventoryTableBody.innerHTML = '';
    
    if (filteredInventory.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="10" style="text-align: center; color: var(--text-secondary);">لم يتم العثور على أدوية بهذا الباركود</td>`;
        inventoryTableBody.appendChild(row);
        return;
    }
    
    filteredInventory.forEach((medicine, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${medicine.name}</td>
            <td>${medicine.type}</td>
            <td>${medicine.barcode || ''}</td>
            <td>${medicine.boxes}</td>
            <td>${medicine.stripsPerBox}</td>
            <td>${medicine.totalStrips}</td>
            <td>${medicine.boxPrice.toFixed(2)} ج.م</td>
            <td>${medicine.stripPrice.toFixed(2)} ج.م</td>
            <td>
                <button class="action-btn edit-btn" data-id="${medicine.id}">تعديل</button>
                <button class="action-btn delete-btn" data-id="${medicine.id}">حذف</button>
            </td>
        `;
        inventoryTableBody.appendChild(row);
    });
}

// فتح نافذة تعديل الدواء
function openEditModal(id) {
    const medicine = inventory.find(item => item.id == id);
    
    if (!medicine) {
        showNotification('الدواء غير موجود', 'error');
        return;
    }
    
    document.getElementById('editId').value = medicine.id;
    document.getElementById('editName').value = medicine.name;
    document.getElementById('editType').value = medicine.type;
    document.getElementById('editBarcode').value = medicine.barcode || '';
    document.getElementById('editBoxes').value = medicine.boxes;
    document.getElementById('editStripsPerBox').value = medicine.stripsPerBox;
    document.getElementById('editStripPrice').value = medicine.stripPrice;
    document.getElementById('editBoxPrice').value = medicine.boxPrice.toFixed(2);
    
    currentEditingId = id;
    editModal.style.display = 'flex';
}

// تأكيد التعديل
function confirmEdit() {
    const id = document.getElementById('editId').value;
    const name = document.getElementById('editName').value.trim();
    const type = document.getElementById('editType').value.trim();
    const barcode = document.getElementById('editBarcode').value.trim();
    const boxes = parseInt(document.getElementById('editBoxes').value);
    const stripsPerBox = parseInt(document.getElementById('editStripsPerBox').value);
    const stripPrice = parseFloat(document.getElementById('editStripPrice').value);
    
    if (!name || !type || !boxes || !stripsPerBox || !stripPrice) {
        showNotification('يرجى ملء جميع الحقول', 'error');
        return;
    }
    
    const medicineIndex = inventory.findIndex(item => item.id == id);
    
    if (medicineIndex === -1) {
        showNotification('الدواء غير موجود', 'error');
        return;
    }
    
    // حساب إجمالي الشرائط الجديد
    const totalStrips = boxes * stripsPerBox;
    
    inventory[medicineIndex] = {
        ...inventory[medicineIndex],
        name: name,
        type: type,
        barcode: barcode,
        boxes: boxes,
        stripsPerBox: stripsPerBox,
        totalStrips: totalStrips,
        stripPrice: stripPrice,
        boxPrice: stripsPerBox * stripPrice
    };
    
    saveData();
    renderInventoryTable();
    loadInventoryToSelect();
    closeModals();
    showNotification('تم تعديل بيانات الدواء بنجاح', 'success');
}

// فتح نافذة حذف الدواء
function openDeleteModal(id) {
    const medicine = inventory.find(item => item.id == id);
    
    if (!medicine) {
        showNotification('الدواء غير موجود', 'error');
        return;
    }
    
    document.getElementById('deleteItemName').textContent = `${medicine.name} - ${medicine.type}`;
    currentDeletingId = id;
    deleteModal.style.display = 'flex';
}

// تأكيد الحذف
function confirmDelete() {
    if (!currentDeletingId) return;
    
    const medicineIndex = inventory.findIndex(item => item.id == currentDeletingId);
    
    if (medicineIndex === -1) {
        showNotification('الدواء غير موجود', 'error');
        return;
    }
    
    inventory.splice(medicineIndex, 1);
    saveData();
    renderInventoryTable();
    loadInventoryToSelect();
    closeModals();
    showNotification('تم حذف الدواء بنجاح', 'success');
}

// فتح نافذة استرداد المبيعات
function openReturnModal(index) {
    if (index < 0 || index >= cart.length) return;
    
    const item = cart[index];
    currentReturningItem = { index, ...item };
    
    document.getElementById('returnItemName').textContent = `${item.name} - ${item.type}`;
    document.getElementById('returnQuantity').value = item.quantity;
    document.getElementById('returnQuantity').max = item.quantity;
    document.getElementById('maxReturn').textContent = `الحد الأقصى للاسترداد: ${item.quantity}`;
    
    returnModal.style.display = 'flex';
}

// تأكيد الاسترداد
function confirmReturn() {
    if (!currentReturningItem) return;
    
    const returnQuantity = parseInt(document.getElementById('returnQuantity').value);
    const { index, quantity } = currentReturningItem;
    
    if (!returnQuantity || returnQuantity <= 0 || returnQuantity > quantity) {
        showNotification('كمية الاسترداد غير صحيحة', 'error');
        return;
    }
    
    if (returnQuantity === quantity) {
        // إذا تم استرداد الكمية بالكامل، احذف العنصر من السلة
        cart.splice(index, 1);
    } else {
        // إذا تم استرداد جزء من الكمية، قلل الكمية فقط
        cart[index].quantity -= returnQuantity;
    }
    
    renderCartTable();
    updateCartTotal();
    closeModals();
    showNotification('تم استرداد الكمية بنجاح', 'success');
}

// إغلاق جميع النماذج المنبثقة
function closeModals() {
    editModal.style.display = 'none';
    deleteModal.style.display = 'none';
    returnModal.style.display = 'none';
    currentEditingId = null;
    currentDeletingId = null;
    currentReturningItem = null;
}

// تحميل بيانات العرض
function loadDataViews() {
    renderInventoryData();
    renderSalesData();
}

// تغيير لسان تبويب عرض البيانات
function changeDataTab(tab) {
    tabBtns.forEach(btn => btn.classList.remove('active'));
    dataViews.forEach(view => view.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(tab).classList.add('active');
}

// عرض بيانات المخزون
function renderInventoryData() {
    inventoryDataBody.innerHTML = '';
    
    inventory.forEach((medicine, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${medicine.name}</td>
            <td>${medicine.type}</td>
            <td>${medicine.barcode || ''}</td>
            <td>${medicine.boxes}</td>
            <td>${medicine.stripsPerBox}</td>
            <td>${medicine.totalStrips}</td>
            <td>${medicine.boxPrice.toFixed(2)} ج.م</td>
            <td>${medicine.stripPrice.toFixed(2)} ج.م</td>
        `;
        inventoryDataBody.appendChild(row);
    });
}

// عرض بيانات المبيعات
function renderSalesData() {
    salesDataBody.innerHTML = '';
    
    // عرض أحدث المبيعات أولاً
    const reversedSales = [...sales].reverse();
    
    reversedSales.forEach((sale, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${reversedSales.length - index}</td>
            <td>${sale.name}</td>
            <td>${sale.quantity}</td>
            <td>${sale.price.toFixed(2)} ج.م</td>
            <td>${sale.type || 'غير محدد'}</td>
            <td>${sale.barcode || ''}</td>
            <td>${sale.date}</td>
        `;
        salesDataBody.appendChild(row);
    });
}

// البحث في بيانات المخزون
function searchInventoryData() {
    const query = inventoryDataSearch.value.trim().toLowerCase();
    
    if (!query) {
        renderInventoryData();
        return;
    }
    
    const filteredInventory = inventory.filter(medicine => 
        medicine.name.toLowerCase().includes(query) ||
        medicine.type.toLowerCase().includes(query)
    );
    
    inventoryDataBody.innerHTML = '';
    
    filteredInventory.forEach((medicine, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${medicine.name}</td>
            <td>${medicine.type}</td>
            <td>${medicine.barcode || ''}</td>
            <td>${medicine.boxes}</td>
            <td>${medicine.stripsPerBox}</td>
            <td>${medicine.totalStrips}</td>
            <td>${medicine.boxPrice.toFixed(2)} ج.م</td>
            <td>${medicine.stripPrice.toFixed(2)} ج.م</td>
        `;
        inventoryDataBody.appendChild(row);
    });
}

// البحث بالباركود في بيانات المخزون
function searchInventoryDataByBarcode() {
    const barcode = inventoryBarcodeDataSearch.value.trim();
    
    if (!barcode) {
        renderInventoryData();
        return;
    }
    
    const filteredInventory = inventory.filter(medicine => 
        medicine.barcode && medicine.barcode.includes(barcode)
    );
    
    inventoryDataBody.innerHTML = '';
    
    if (filteredInventory.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="9" style="text-align: center; color: var(--text-secondary);">لم يتم العثور على أدوية بهذا الباركود</td>`;
        inventoryDataBody.appendChild(row);
        return;
    }
    
    filteredInventory.forEach((medicine, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${medicine.name}</td>
            <td>${medicine.type}</td>
            <td>${medicine.barcode || ''}</td>
            <td>${medicine.boxes}</td>
            <td>${medicine.stripsPerBox}</td>
            <td>${medicine.totalStrips}</td>
            <td>${medicine.boxPrice.toFixed(2)} ج.م</td>
            <td>${medicine.stripPrice.toFixed(2)} ج.م</td>
        `;
        inventoryDataBody.appendChild(row);
    });
}

// البحث في بيانات المبيعات
function searchSalesData() {
    const query = salesDataSearch.value.trim().toLowerCase();
    
    if (!query) {
        renderSalesData();
        return;
    }
    
    const filteredSales = sales.filter(sale => 
        sale.name.toLowerCase().includes(query) || 
        sale.type.toLowerCase().includes(query)
    );
    
    salesDataBody.innerHTML = '';
    
    const reversedFilteredSales = [...filteredSales].reverse();
    
    reversedFilteredSales.forEach((sale, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${reversedFilteredSales.length - index}</td>
            <td>${sale.name}</td>
            <td>${sale.quantity}</td>
            <td>${sale.price.toFixed(2)} ج.م</td>
            <td>${sale.type || 'غير محدد'}</td>
            <td>${sale.barcode || ''}</td>
            <td>${sale.date}</td>
        `;
        salesDataBody.appendChild(row);
    });
}

// البحث بالباركود في بيانات المبيعات
function searchSalesDataByBarcode() {
    const barcode = salesBarcodeDataSearch.value.trim();
    
    if (!barcode) {
        renderSalesData();
        return;
    }
    
    const filteredSales = sales.filter(sale => 
        sale.barcode && sale.barcode.includes(barcode)
    );
    
    salesDataBody.innerHTML = '';
    
    if (filteredSales.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="7" style="text-align: center; color: var(--text-secondary);">لم يتم العثور على مبيعات بهذا الباركود</td>`;
        salesDataBody.appendChild(row);
        return;
    }
    
    const reversedFilteredSales = [...filteredSales].reverse();
    
    reversedFilteredSales.forEach((sale, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${reversedFilteredSales.length - index}</td>
            <td>${sale.name}</td>
            <td>${sale.quantity}</td>
            <td>${sale.price.toFixed(2)} ج.م</td>
            <td>${sale.type || 'غير محدد'}</td>
            <td>${sale.barcode || ''}</td>
            <td>${sale.date}</td>
        `;
        salesDataBody.appendChild(row);
    });
}

// حفظ البيانات في localStorage
function saveData() {
    localStorage.setItem('pharmacyInventory', JSON.stringify(inventory));
    localStorage.setItem('pharmacySales', JSON.stringify(sales));
}

// عرض الإشعارات
function showNotification(message, type = 'success') {
    notification.textContent = message;
    notification.className = 'notification';
    
    if (type === 'error') {
        notification.classList.add('error');
    }
    
    notification.style.display = 'block';
    
    setTimeout(() => {
        notification.style.display = 'none';
    }, 3000);
}