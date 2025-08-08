// Global variables
let currentUser = null;
let users = JSON.parse(localStorage.getItem('users')) || [];
let products = [];
let seasons = {
    'ربيع 2024': [],
    'صيف 2024': [],
    'خريف 2024': [],
    'شتاء 2024': []
};

// Authentication functions
async function checkAuthStatus() {
    try {
        const response = await fetch('/api/current-user', {
            credentials: 'include'
        });
        const data = await response.json();
        
        if (data.user) {
            currentUser = data.user;
            showUserInfo(data.user);
            await loadUserData();
        } else {
            // Redirect to login page if not authenticated
            window.location.href = '/login.html';
        }
    } catch (error) {
        console.error('Error checking auth status:', error);
        window.location.href = '/login.html';
    }
}

function showUserInfo(user) {
    const userInfo = document.getElementById('user-info');
    const username = document.getElementById('username');
    
    if (userInfo && username) {
        username.textContent = `مرحباً، ${user.username}`;
        userInfo.style.display = 'flex';
    }
}

async function logout() {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST',
            credentials: 'include'
        });
        
        if (response.ok) {
            currentUser = null;
            window.location.href = '/login.html';
        }
    } catch (error) {
        console.error('Error logging out:', error);
    }
}

async function loadUserData() {
    try {
        // Load user's products
        const productsResponse = await fetch('/api/products', {
            credentials: 'include'
        });
        if (productsResponse.ok) {
            const data = await productsResponse.json();
            products = data.products || [];
        }
        
        // Load seasons
        const seasonsResponse = await fetch('/api/seasons', {
            credentials: 'include'
        });
        if (seasonsResponse.ok) {
            const data = await seasonsResponse.json();
            seasons = data.seasons || seasons;
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Debug: Log initial state
console.log('Script loaded. Initial products:', products);
console.log('Initial seasons:', seasons);

// Ensure deleteProduct function is available globally
window.deleteProduct = function(productId) {
    console.log('Global deleteProduct called with ID:', productId);
    
    if (!productId) {
        console.error('Product ID is missing');
        showMessage('خطأ: معرف المنتج مفقود', 'error');
        return;
    }
    
    console.log('Current products before deletion:', products);
    
    const productExists = products.find(p => p.id === productId);
    if (!productExists) {
        console.error('Product not found with ID:', productId);
        showMessage('خطأ: المنتج غير موجود', 'error');
        return;
    }
    
    const confirmDelete = confirm(`هل أنت متأكد من حذف المنتج "${productExists.name}"؟`);
    console.log('User confirmation:', confirmDelete);
    
    if (confirmDelete) {
        products = products.filter(p => p.id !== productId);
        console.log('Products after deletion:', products);
        
        saveProducts();
        loadProducts();
        showMessage('تم حذف المنتج بنجاح', 'success');
    } else {
        console.log('User cancelled deletion');
    }
};

// DOM elements
const heroSection = document.getElementById('hero-section');
const contentSections = document.querySelectorAll('.content-section');
const navLinks = document.querySelectorAll('.nav-link');
const ctaButton = document.querySelector('.cta-button');
const productForm = document.getElementById('product-form');
const productsGrid = document.getElementById('products-grid');
const seasonSelect = document.getElementById('season-select');
const seasonProductsGrid = document.getElementById('season-products-grid');
const filterTabs = document.querySelectorAll('.filter-tab');
const modal = document.getElementById('product-modal');
const modalContent = document.getElementById('modal-product-details');
const closeModal = document.querySelector('.close');

// Initialize the application
document.addEventListener('DOMContentLoaded', async function() {
    // Check authentication status first
    await checkAuthStatus();
    
    // Setup logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    initializeNavigation();
    setupEventListeners();
    
    // Load products and seasons (now from database)
    loadProducts();
    loadSeasons();
    
    // Show hero section by default
    showSection('hero-section');
});

// Navigation Functions
function showSection(sectionId) {
    // Hide all content sections
    contentSections.forEach(section => {
        section.classList.remove('active');
    });
    
    // Show hero section or specific content section
    if (sectionId === 'hero-section') {
        if (heroSection) {
            heroSection.style.display = 'block';
            // Smooth scroll to top for hero section
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    } else {
        if (heroSection) {
            heroSection.style.display = 'none';
        }
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            // Add active class with slight delay for smooth transition
            setTimeout(() => {
                targetSection.classList.add('active');
            }, 10);
            
            // Enhanced smooth scroll to the section with better positioning
            setTimeout(() => {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                    inline: 'nearest'
                });
                
                // Additional scroll adjustment for better positioning
                setTimeout(() => {
                    const headerHeight = 80; // Adjust based on your header height
                    const elementPosition = targetSection.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - headerHeight;
                    
                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                }, 100);
            }, 50);
            
            // Load products if showing products list
            if (sectionId === 'products-list') {
                loadProducts();
            }
            
            // Load seasons if showing seasonal products
            if (sectionId === 'seasonal-products') {
                loadSeasons();
            }
        }
    }
    
    // Update navigation active state
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-section') === sectionId) {
            link.classList.add('active');
        }
    });
}

// Smooth scroll utility function
function smoothScrollTo(elementId, offset = 80) {
    const element = document.getElementById(elementId);
    if (element) {
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - offset;
        
        window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
        });
    }
}

// Enhanced smooth scroll for any element
function smoothScrollToElement(element, offset = 80) {
    if (element) {
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - offset;
        
        window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
        });
    }
}

// Navigation
function initializeNavigation() {
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetSection = this.getAttribute('data-section');
            if (targetSection) {
                showSection(targetSection);
            }
        });
    });
    
    // CTA button navigation
    if (ctaButton) {
        ctaButton.addEventListener('click', function(e) {
            e.preventDefault();
            showSection('add-product');
        });
    }
    
    // Mobile navigation toggle
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            navToggle.classList.toggle('active');
        });
    }
    
    // Close mobile menu when clicking on nav links (after navigation)
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            // Small delay to allow navigation to complete first
            setTimeout(() => {
                navMenu.classList.remove('active');
                navToggle.classList.remove('active');
            }, 100);
        });
    });
    
    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!navToggle.contains(e.target) && !navMenu.contains(e.target)) {
            navMenu.classList.remove('active');
            navToggle.classList.remove('active');
        }
    });
}

// Event Listeners
// Add smooth scroll to all buttons and links
function addSmoothScrollToAllButtons() {
    // Add smooth scroll to all buttons with data-scroll attribute
    const scrollButtons = document.querySelectorAll('[data-scroll]');
    scrollButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('data-scroll');
            smoothScrollTo(targetId);
        });
    });
    
    // Add smooth scroll to CTA button
    const ctaButtons = document.querySelectorAll('.cta-button');
    ctaButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            showSection('add-product');
        });
    });
    
    // Add smooth scroll to any link with href starting with #
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    anchorLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            if (targetId) {
                smoothScrollTo(targetId);
            }
        });
    });
}

function setupEventListeners() {
    // Initialize smooth scroll for all buttons
    addSmoothScrollToAllButtons();
    
    const fetchProductBtn = document.getElementById('fetch-product');
    const addProductBtn = document.getElementById('add-product-btn');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const addSeasonBtn = document.getElementById('add-season-btn');
    const seasonModal = document.getElementById('season-modal');
    const productUrlInput = document.getElementById('product-url');
    
    // CTA Button
    if (ctaButton) {
        ctaButton.addEventListener('click', () => {
            showSection('add-product');
        });
    }
    
    // Auto-fetch product info when URL is entered
    if (productUrlInput) {
        let debounceTimer;
        productUrlInput.addEventListener('input', function() {
            clearTimeout(debounceTimer);
            const url = this.value.trim();
            
            // Check if URL is valid and complete
            if (isValidUrl(url)) {
                debounceTimer = setTimeout(() => {
                    fetchProductInfo();
                }, 1000); // Wait 1 second after user stops typing
            }
        });
        
        // Also trigger on paste
        productUrlInput.addEventListener('paste', function() {
            setTimeout(() => {
                const url = this.value.trim();
                if (isValidUrl(url)) {
                    fetchProductInfo();
                }
            }, 100);
        });
    }
    
    if (fetchProductBtn) {
        fetchProductBtn.addEventListener('click', fetchProductInfo);
    }

    // Add product button
    if (addProductBtn) {
        addProductBtn.addEventListener('click', addProduct);
    }
    
    // Product form submission
    if (productForm) {
        productForm.addEventListener('submit', addProduct);
    }
    
    // Filter tabs
    if (filterTabs) {
        filterTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const filter = tab.getAttribute('data-filter');
                filterProducts(filter);
            });
        });
    }
    
    if (seasonSelect) {
        seasonSelect.addEventListener('change', function() {
            filterSeasonalProducts(this.value);
        });
    }
    
    if (addSeasonBtn) {
        addSeasonBtn.addEventListener('click', function() {
            if (seasonModal) {
                seasonModal.style.display = 'block';
            }
        });
    }
    
    if (closeModal) {
        closeModal.addEventListener('click', function() {
            if (seasonModal) {
                seasonModal.style.display = 'none';
            }
        });
    }
    

    
    // Modal close
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }
    
    window.addEventListener('click', function(e) {
        if (seasonModal && e.target === seasonModal) {
            seasonModal.style.display = 'none';
        }
    });
}

// Product Functions
async function fetchProductInfo() {
    const productUrlInput = document.getElementById('product-url');
    const fetchProductBtn = document.getElementById('fetch-product');
    const productPreview = document.getElementById('product-preview');
    
    if (!productUrlInput) return;
    
    const url = productUrlInput.value.trim();
    if (!url) {
        showMessage('يرجى إدخال رابط المنتج', 'error');
        return;
    }
    
    // Show loading
    if (fetchProductBtn) {
        fetchProductBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التحليل التلقائي...';
        fetchProductBtn.disabled = true;
    }
    
    // Add visual indicator to input field
    if (productUrlInput) {
        productUrlInput.style.borderColor = '#667eea';
        productUrlInput.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
    }
    
    try {
        // Simulate API call to fetch product info
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Extract product data from URL
        const productData = {
            name: await extractProductName(url),
            description: generateProductDescription(url),
            image: await extractProductImage(url),
            url: url
        };
        
        displayProductPreview(productData);
        showMessage('تم تحليل المنتج تلقائياً بنجاح!', 'success');
        
    } catch (error) {
        showMessage('حدث خطأ أثناء جلب معلومات المنتج', 'error');
    } finally {
        if (fetchProductBtn) {
            fetchProductBtn.innerHTML = '<i class="fas fa-magic"></i> جلب المعلومات';
            fetchProductBtn.disabled = false;
        }
        
        // Reset input field styling
        if (productUrlInput) {
            productUrlInput.style.borderColor = '';
            productUrlInput.style.boxShadow = '';
        }
    }
}

function isValidUrl(string) {
    try {
        const url = new URL(string);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
}

async function extractProductName(url) {
    try {
        const domain = extractDomainFromUrl(url);
        
        // Extract product name based on URL patterns
        if (domain.includes('etsy.com')) {
            const match = url.match(/\/listing\/\d+\/([^?]+)/);
            if (match) {
                return decodeURIComponent(match[1].replace(/-/g, ' '));
            }
        } else if (domain.includes('amazon.')) {
            const match = url.match(/\/dp\/[A-Z0-9]+\/([^?]+)/) || url.match(/\/([^?\/]+)\/dp\//);
            if (match) {
                return decodeURIComponent(match[1].replace(/-/g, ' '));
            }
        } else if (domain.includes('ebay.')) {
            const match = url.match(/\/itm\/([^?\/]+)/);
            if (match) {
                return decodeURIComponent(match[1].replace(/-/g, ' '));
            }
        }
        
        // Fallback: try to extract from URL path
        const pathParts = new URL(url).pathname.split('/').filter(part => part.length > 0);
        const lastPart = pathParts[pathParts.length - 1];
        if (lastPart && lastPart.length > 3) {
            return decodeURIComponent(lastPart.replace(/[-_]/g, ' '));
        }
        
        return 'منتج من ' + domain;
    } catch {
        return 'منتج غير معروف';
    }
}

async function extractProductImage(url) {
    try {
        const domain = extractDomainFromUrl(url);
        
        // Try to fetch actual product images from the URL
        if (domain.includes('etsy.com')) {
            return await fetchEtsyProductImages(url);
        } else if (domain.includes('amazon.')) {
            return await fetchAmazonProductImages(url);
        } else if (domain.includes('ebay.')) {
            return await fetchEbayProductImages(url);
        } else if (domain.includes('shopify.') || domain.includes('myshopify.com')) {
            return await fetchShopifyProductImages(url);
        } else if (domain.includes('aliexpress.')) {
            return await fetchAliExpressProductImages(url);
        } else {
            // Try generic web scraping for other sites
            return await fetchGenericWebImages(url);
        }
        
        // Fallback to generic product images
        return await fetchGenericProductImages(domain);
    } catch {
        return 'https://via.placeholder.com/400x300/667eea/ffffff?text=صورة+المنتج';
    }
}

async function fetchEtsyProductImages(url) {
    try {
        // Use a CORS proxy to fetch the actual page
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        const data = await response.json();
        
        if (data.contents) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(data.contents, 'text/html');
            
            // Extract images from Etsy page
            const images = [];
            
            // Try different selectors for Etsy images
            const imageSelectors = [
                'img[data-src*="il_794xN"]',
                'img[src*="il_794xN"]',
                '.carousel-image img',
                '.listing-page-image img',
                'img[alt*="listing"]'
            ];
            
            for (const selector of imageSelectors) {
                const imgElements = doc.querySelectorAll(selector);
                imgElements.forEach(img => {
                    const src = img.getAttribute('data-src') || img.getAttribute('src');
                    if (src && src.includes('etsystatic.com') && !images.includes(src)) {
                        images.push(src);
                    }
                });
                if (images.length >= 5) break;
            }
            
            if (images.length > 0) {
                return images.slice(0, 5);
            }
        }
    } catch (e) {
        console.log('Error fetching Etsy images:', e);
    }
    return await fetchGenericProductImages('etsy.com');
}

async function fetchAmazonProductImages(url) {
    try {
        // Use a CORS proxy to fetch the actual page
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        const data = await response.json();
        
        if (data.contents) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(data.contents, 'text/html');
            
            // Extract images from Amazon page
            const images = [];
            
            // Try different selectors for Amazon images
            const imageSelectors = [
                '#landingImage',
                '#imgBlkFront',
                '.a-dynamic-image',
                'img[data-src*="images/I/"]',
                'img[src*="images/I/"]',
                '.image.item img',
                '#altImages img'
            ];
            
            for (const selector of imageSelectors) {
                const imgElements = doc.querySelectorAll(selector);
                imgElements.forEach(img => {
                    const src = img.getAttribute('data-src') || img.getAttribute('src') || img.getAttribute('data-a-dynamic-image');
                    if (src) {
                        // Parse dynamic image data if it exists
                        if (src.startsWith('{')) {
                            try {
                                const imageData = JSON.parse(src);
                                const imageUrl = Object.keys(imageData)[0];
                                if (imageUrl && imageUrl.includes('images/I/') && !images.includes(imageUrl)) {
                                    images.push(imageUrl);
                                }
                            } catch (e) {}
                        } else if (src.includes('images/I/') && !images.includes(src)) {
                            images.push(src);
                        }
                    }
                });
                if (images.length >= 5) break;
            }
            
            if (images.length > 0) {
                return images.slice(0, 5);
            }
        }
    } catch (e) {
        console.log('Error fetching Amazon images:', e);
    }
    return await fetchGenericProductImages('amazon.com');
}

async function fetchEbayProductImages(url) {
    try {
        // Use a CORS proxy to fetch the actual page
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        const data = await response.json();
        
        if (data.contents) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(data.contents, 'text/html');
            
            // Extract images from eBay page
            const images = [];
            
            // Try different selectors for eBay images
            const imageSelectors = [
                '#icImg',
                '#mainImgHldr img',
                '.ux-image-carousel-item img',
                '.ux-image-filmstrip-carousel-item img',
                'img[src*="ebayimg.com"]',
                '.img img',
                '#PicturePanel img'
            ];
            
            for (const selector of imageSelectors) {
                const imgElements = doc.querySelectorAll(selector);
                imgElements.forEach(img => {
                    const src = img.getAttribute('data-src') || img.getAttribute('src');
                    if (src && src.includes('ebayimg.com') && !images.includes(src)) {
                        // Convert to high resolution if possible
                        const highResSrc = src.replace(/s-l\d+/, 's-l1600');
                        images.push(highResSrc);
                    }
                });
                if (images.length >= 5) break;
            }
            
            if (images.length > 0) {
                return images.slice(0, 5);
            }
        }
    } catch (e) {
        console.log('Error fetching eBay images:', e);
    }
    return await fetchGenericProductImages('ebay.com');
}

async function fetchShopifyProductImages(url) {
    try {
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        const data = await response.json();
        
        if (data.contents) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(data.contents, 'text/html');
            
            const images = [];
            const imageSelectors = [
                '.product__media img',
                '.product-single__photo img',
                '.product-photo-container img',
                'img[src*="cdn.shopify.com"]',
                '.product-image-main img',
                '.featured-image img'
            ];
            
            for (const selector of imageSelectors) {
                const imgElements = doc.querySelectorAll(selector);
                imgElements.forEach(img => {
                    const src = img.getAttribute('data-src') || img.getAttribute('src');
                    if (src && src.includes('shopify.com') && !images.includes(src)) {
                        images.push(src);
                    }
                });
                if (images.length >= 5) break;
            }
            
            if (images.length > 0) {
                return images.slice(0, 5);
            }
        }
    } catch (e) {
        console.log('Error fetching Shopify images:', e);
    }
    return await fetchGenericProductImages('shopify.com');
}

async function fetchAliExpressProductImages(url) {
    try {
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        const data = await response.json();
        
        if (data.contents) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(data.contents, 'text/html');
            
            const images = [];
            const imageSelectors = [
                '.images-view-item img',
                '.product-image img',
                'img[src*="alicdn.com"]',
                '.image-view img',
                '.main-image img'
            ];
            
            for (const selector of imageSelectors) {
                const imgElements = doc.querySelectorAll(selector);
                imgElements.forEach(img => {
                    const src = img.getAttribute('data-src') || img.getAttribute('src');
                    if (src && src.includes('alicdn.com') && !images.includes(src)) {
                        images.push(src);
                    }
                });
                if (images.length >= 5) break;
            }
            
            if (images.length > 0) {
                return images.slice(0, 5);
            }
        }
    } catch (e) {
        console.log('Error fetching AliExpress images:', e);
    }
    return await fetchGenericProductImages('aliexpress.com');
}

async function fetchGenericWebImages(url) {
    try {
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        const data = await response.json();
        
        if (data.contents) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(data.contents, 'text/html');
            
            const images = [];
            
            // Generic selectors for product images
            const imageSelectors = [
                'meta[property="og:image"]',
                '.product-image img',
                '.product-photo img',
                '.main-image img',
                '.featured-image img',
                'img[alt*="product"]',
                'img[alt*="Product"]',
                'img[class*="product"]',
                'img[id*="product"]'
            ];
            
            // First try Open Graph image
            const ogImage = doc.querySelector('meta[property="og:image"]');
            if (ogImage) {
                const content = ogImage.getAttribute('content');
                if (content) images.push(content);
            }
            
            // Then try other selectors
            for (const selector of imageSelectors) {
                if (selector.includes('meta')) continue; // Skip meta tags
                
                const imgElements = doc.querySelectorAll(selector);
                imgElements.forEach(img => {
                    const src = img.getAttribute('data-src') || img.getAttribute('src');
                    if (src && src.startsWith('http') && !images.includes(src)) {
                        images.push(src);
                    }
                });
                if (images.length >= 5) break;
            }
            
            if (images.length > 0) {
                return images.slice(0, 5);
            }
        }
    } catch (e) {
        console.log('Error fetching generic web images:', e);
    }
    
    // Fallback to domain-specific generic images
    const domain = extractDomainFromUrl(url);
    return await fetchGenericProductImages(domain);
}

async function fetchGenericProductImages(domain) {
    const randomId = Math.floor(Math.random() * 1000);
    const categories = {
        'etsy.com': 'handmade,craft,art',
        'amazon.com': 'electronics,gadget,tech',
        'ebay.com': 'vintage,collectible,antique',
        'shopify.com': 'fashion,style,modern',
        'aliexpress.com': 'electronics,gadgets,tech'
    };
    
    const category = categories[domain] || 'product,item,goods';
    
    return [
        `https://source.unsplash.com/400x300/?${category}&sig=${randomId}`,
        `https://source.unsplash.com/400x300/?${category}&sig=${randomId + 1}`,
        `https://source.unsplash.com/400x300/?${category}&sig=${randomId + 2}`,
        `https://source.unsplash.com/400x300/?${category}&sig=${randomId + 3}`,
        `https://source.unsplash.com/400x300/?${category}&sig=${randomId + 4}`
    ];
}

function extractDomainFromUrl(url) {
    try {
        return new URL(url).hostname.replace('www.', '');
    } catch {
        return 'موقع غير معروف';
    }
}

function generateProductDescription(url) {
    const domain = extractDomainFromUrl(url);
    
    const baseDescriptions = {
        'etsy.com': [
            'منتج يدوي فريد من نوعه، مصنوع بعناية فائقة ومواد عالية الجودة.',
            'تصميم حصري وأنيق يناسب جميع الأذواق.',
            'مثالي للهدايا أو الديكور المنزلي.',
            'صناعة يدوية تقليدية بلمسة عصرية.'
        ],
        'amazon.com': [
            'منتج عالي الجودة مع ضمان الشركة المصنعة.',
            'توصيل سريع وموثوق في جميع أنحاء المملكة.',
            'تقييمات ممتازة من آلاف العملاء الراضين.',
            'خدمة عملاء متميزة وإرجاع مجاني.'
        ],
        'ebay.com': [
            'منتج بسعر تنافسي وجودة مضمونة.',
            'حالة ممتازة مع ضمان البائع.',
            'شحن آمن وسريع مع تتبع الشحنة.',
            'فرصة رائعة للحصول على منتج مميز.'
        ],
        'shopify.com': [
            'منتج حصري من متجر متخصص.',
            'تصميم مبتكر وجودة استثنائية.',
            'مواد فاخرة ومقاومة للاستخدام اليومي.',
            'استثمار طويل الأمد في الجودة والأناقة.'
        ]
    };
    
    const marketAnalysis = [
        '\n\n📊 تحليل السوق السعودي:',
        '• طلب متزايد على هذا النوع من المنتجات',
        '• مناسب للثقافة والذوق السعودي',
        '• فرصة استثمارية ممتازة للمتاجر الإلكترونية',
        '• إمكانية تحقيق هوامش ربح جيدة'
    ];
    
    const domainDesc = baseDescriptions[domain] || [
        'منتج عالي الجودة متوفر عبر الإنترنت.',
        'مواصفات ممتازة وسعر مناسب.',
        'مناسب للاستخدام الشخصي أو التجاري.',
        'جودة مضمونة وخدمة موثوقة.'
    ];
    
    return domainDesc.join(' ') + marketAnalysis.join('\n');
}



function displayProductPreview(productData) {
    const productName = document.getElementById('product-name');
    const productDescription = document.getElementById('product-description');
    const productPreview = document.getElementById('product-preview');
    
    // Handle multiple images
    const images = Array.isArray(productData.image) ? productData.image : [productData.image];
    
    // Update image elements
    for (let i = 1; i <= 5; i++) {
        const imgElement = document.getElementById(`preview-img-${i}`);
        if (imgElement) {
            if (images[i-1]) {
                imgElement.src = images[i-1];
                imgElement.style.display = 'block';
            } else {
                imgElement.style.display = 'none';
            }
        }
    }
    
    // Update indicators visibility
    const indicators = document.querySelectorAll('.indicator');
    indicators.forEach((indicator, index) => {
        if (images[index]) {
            indicator.style.display = 'block';
        } else {
            indicator.style.display = 'none';
        }
    });
    
    // Set up image gallery functionality
    setupImageGallery();
    
    if (productName) productName.value = productData.name;
    if (productDescription) productDescription.value = productData.description;
    if (productPreview) productPreview.style.display = 'block';
}

function setupImageGallery() {
    const indicators = document.querySelectorAll('.indicator');
    const images = document.querySelectorAll('.preview-image');
    
    // Remove existing event listeners
    indicators.forEach(indicator => {
        indicator.replaceWith(indicator.cloneNode(true));
    });
    
    // Re-select after cloning
    const newIndicators = document.querySelectorAll('.indicator');
    
    newIndicators.forEach((indicator, index) => {
        indicator.addEventListener('click', () => {
            // Remove active class from all
            newIndicators.forEach(ind => ind.classList.remove('active'));
            images.forEach(img => img.classList.remove('active'));
            
            // Add active class to clicked
            indicator.classList.add('active');
            const targetImage = document.getElementById(`preview-img-${index + 1}`);
            if (targetImage) {
                targetImage.classList.add('active');
            }
        });
    });
    
    // Auto-switch images every 3 seconds
    let currentImageIndex = 0;
    const visibleImages = Array.from(images).filter(img => img.style.display !== 'none');
    
    if (visibleImages.length > 1) {
        setInterval(() => {
            currentImageIndex = (currentImageIndex + 1) % visibleImages.length;
            
            // Remove active class from all
            newIndicators.forEach(ind => ind.classList.remove('active'));
            images.forEach(img => img.classList.remove('active'));
            
            // Add active class to current
            if (newIndicators[currentImageIndex]) {
                newIndicators[currentImageIndex].classList.add('active');
            }
            if (visibleImages[currentImageIndex]) {
                visibleImages[currentImageIndex].classList.add('active');
            }
        }, 3000);
    }
}

function addProduct(event) {
    if (event) event.preventDefault();
    
    const productUrlInput = document.getElementById('product-url');
    const productName = document.getElementById('product-name');
    const productDescription = document.getElementById('product-description');
    const previewImg = document.getElementById('preview-img');
    const productPreview = document.getElementById('product-preview');
    
    const name = productName ? productName.value.trim() : '';
    const description = productDescription ? productDescription.value.trim() : '';
    const url = productUrlInput ? productUrlInput.value.trim() : '';
    
    // Get all preview images
    const images = [];
    for (let i = 1; i <= 5; i++) {
        const img = document.getElementById(`preview-img-${i}`);
        if (img && img.src && img.style.display !== 'none' && !img.src.includes('placeholder')) {
            images.push(img.src);
        }
    }
    const image = images.length > 0 ? images : [previewImg ? previewImg.src : ''];
    
    if (!name || !description || !url) {
        showMessage('يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }
    
    const product = {
        id: Date.now().toString(),
        name,
        description,
        url,
        image,
        status: 'pending',
        approved: false,
        dateAdded: new Date().toLocaleDateString('ar-SA'),

    };
    
    products.push(product);
    saveProducts();
    
    // Reset form
    if (productUrlInput) productUrlInput.value = '';
    if (productName) productName.value = '';
    if (productDescription) productDescription.value = '';
    if (productPreview) productPreview.style.display = 'none';
    
    showMessage('تم إضافة المنتج بنجاح!', 'success');
    
    // Refresh products list if currently viewing it
    if (document.getElementById('products-list').style.display !== 'none') {
        loadProducts();
    }
}



// Product Display and Management
function loadProducts() {
    console.log('Loading products...');
    console.log('Current products array:', products);
    
    // Reload from localStorage to ensure we have latest data
    try {
        const storedProducts = localStorage.getItem('products');
        if (storedProducts) {
            products = JSON.parse(storedProducts);
            console.log('Products loaded from localStorage:', products);
        }
    } catch (error) {
        console.error('Error loading products from localStorage:', error);
    }
    
    displayProducts(products);
}

function displayProducts(productsToShow) {
    if (!productsGrid) return;
    
    productsGrid.innerHTML = '';
    
    if (productsToShow.length === 0) {
        productsGrid.innerHTML = '<div class="no-products">لا توجد منتجات لعرضها</div>';
        return;
    }
    
    productsToShow.forEach(product => {
        const productCard = createProductCard(product);
        productsGrid.appendChild(productCard);
    });
}

function createProductCard(product) {
    console.log('Creating product card for:', product);
    const card = document.createElement('div');
    card.className = 'product-card';
    
    // Handle multiple images
    const images = Array.isArray(product.image) ? product.image : [product.image];
    const mainImage = images[0] || 'https://via.placeholder.com/300x200?text=صورة+غير+متاحة';
    
    // Create image gallery HTML
    let imageGalleryHTML = '';
    if (images.length > 1) {
        const thumbnailsHTML = images.slice(0, 5).map((img, index) => 
            `<img src="${img}" alt="صورة ${index + 1}" class="thumbnail" onclick="changeMainImage(this, '${product.id}')" onerror="this.style.display='none'">`
        ).join('');
        
        imageGalleryHTML = `
            <div class="image-thumbnails">
                ${thumbnailsHTML}
            </div>
        `;
    }
    
    card.innerHTML = `
        <div class="product-image">
            <img id="main-img-${product.id}" src="${mainImage}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300x200?text=صورة+غير+متاحة'">
            ${imageGalleryHTML}
            <div class="status-badge ${product.status === 'approved' ? 'status-approved' : 'status-pending'}">
                ${getStatusText(product.status)}
            </div>
        </div>
        <div class="product-info">
            <h3 class="product-name">${product.name}</h3>
            <p class="product-description">${product.description}</p>
            ${product.localSave ? `
                <div class="local-save-info">
                    <small style="color: #28a745; font-weight: bold;">
                        <i class="fas fa-folder"></i> محفوظ محلياً: ${product.localSave.saved_count} صورة
                    </small>
                </div>
            ` : ''}
            <div class="product-actions">
                <button class="btn-small btn-success" onclick="toggleApproval('${product.id}')">
                    <i class="fas fa-${product.status === 'approved' ? 'times' : 'check'}"></i>
                    ${product.status === 'approved' ? 'إلغاء الاعتماد' : 'اعتماد'}
                </button>
                <button class="btn-small btn-primary" onclick="openProductUrl('${product.url}')">
                    <i class="fas fa-eye"></i> عرض
                </button>
                <button class="btn-small btn-warning" onclick="downloadProductImages(products.find(p => p.id === '${product.id}'))">
                    <i class="fas fa-download"></i> حفظ محلياً
                </button>
                <button class="btn-small btn-danger" onclick="deleteProduct('${product.id}')" data-product-id="${product.id}">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </div>
        </div>
    `;
    
    // Add event listener as backup
    const deleteBtn = card.querySelector('.btn-danger');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Delete button clicked via event listener');
            const productId = this.getAttribute('data-product-id');
            deleteProduct(productId);
        });
    }
    
    console.log('Product card created successfully');
    return card;
}

// Function to change main image in product card
function changeMainImage(thumbnailImg, productId) {
    const mainImg = document.getElementById(`main-img-${productId}`);
    if (mainImg && thumbnailImg.src) {
        mainImg.src = thumbnailImg.src;
        
        // Add visual feedback
        const thumbnails = thumbnailImg.parentElement.querySelectorAll('.thumbnail');
        thumbnails.forEach(thumb => thumb.classList.remove('active'));
        thumbnailImg.classList.add('active');
    }
}

function getStatusText(status) {
    const statusMap = {
        'pending': 'غير معتمد',
        'approved': 'معتمد',
        'rejected': 'مرفوض'
    };
    return statusMap[status] || 'غير محدد';
}

function filterProducts(filter) {
    const filterTabs = document.querySelectorAll('.filter-tab');
    filterTabs.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const filteredProducts = filter === 'all' ? products : products.filter(p => p.status === filter);
    
    displayProducts(filteredProducts);
}

// Product Actions
function openProductUrl(url) {
    window.open(url, '_blank');
}

function downloadImages(localPath, productId = null) {
    console.log('Download function called with:', { localPath, productId });
    
    // إذا كان هناك معرف منتج، ابحث عن المنتج وحمل صوره
    if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            downloadProductImages(product);
            return;
        }
    }
    
    showMessage('سيتم حفظ الصور محلياً', 'info');
}

// وظيفة جديدة لتحميل صور المنتج مباشرة
async function downloadProductImages(product) {
    console.log('Downloading images for product:', product);
    
    if (!product.image) {
        showMessage('لا توجد صور للتحميل', 'error');
        return;
    }
    
    const images = Array.isArray(product.image) ? product.image : [product.image];
    
    showMessage(`جاري إنشاء ملف مضغوط يحتوي على ${images.length} صورة...`, 'info');
    
    // حفظ الصور محلياً باسم المنتج
    saveImagesLocally(product, images);
    
    try {
        const zip = new JSZip();
        let processedCount = 0;
        
        // تحميل جميع الصور وإضافتها للملف المضغوط
        for (let index = 0; index < images.length; index++) {
            const imageUrl = images[index];
            
            try {
                const response = await fetch(imageUrl, {
                    mode: 'cors',
                    credentials: 'omit'
                });
                
                if (response.ok) {
                    const blob = await response.blob();
                    const fileName = `${product.name}_صورة_${index + 1}.jpg`;
                    zip.file(fileName, blob);
                    processedCount++;
                } else {
                    console.log(`فشل في تحميل الصورة ${index + 1}:`, response.status);
                }
            } catch (error) {
                console.log(`خطأ في تحميل الصورة ${index + 1}:`, error);
            }
        }
        
        if (processedCount === 0) {
            showMessage('فشل في تحميل جميع الصور', 'error');
            return;
        }
        
        // إنشاء الملف المضغوط وتحميله
        const zipBlob = await zip.generateAsync({type: 'blob'});
        const zipUrl = window.URL.createObjectURL(zipBlob);
        
        const link = document.createElement('a');
        link.href = zipUrl;
        link.download = `${product.name}_صور.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(zipUrl);
        
        showMessage(`تم تحميل ملف مضغوط يحتوي على ${processedCount} صورة بنجاح`, 'success');
        
    } catch (error) {
        console.error('خطأ في إنشاء الملف المضغوط:', error);
        showMessage('فشل في إنشاء الملف المضغوط', 'error');
    }
}



async function saveImagesLocally(product, imageUrls) {
    try {
        showMessage('بدء حفظ الصور محلياً...', 'info');
        
        const response = await fetch('/save-images-locally', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                product_name: product.name,
                image_urls: imageUrls,
                product_id: product.id,
                season: product.season || 'غير محدد'
            })
        });
        
        if (response.ok) {
            const result = await response.json();
            showMessage(`تم حفظ ${result.saved_count} صورة محلياً في: ${result.folder_path}`, 'success');
            
            // تحديث معلومات الحفظ المحلي في المنتج
            product.localSave = {
                folder_path: result.folder_path,
                saved_count: result.saved_count,
                saved_at: new Date().toISOString()
            };
            saveProducts();
            loadProducts();
            showMessage('تم تحديث معلومات الحفظ المحلي للمنتج', 'info');
        } else {
            const errorText = await response.text();
            console.error('Server response:', errorText);
            throw new Error(`فشل في حفظ الصور محلياً: ${response.status}`);
        }
    } catch (error) {
        console.error('Error saving images locally:', error);
        if (error.message.includes('fetch')) {
            showMessage('تعذر الاتصال بالخادم. تأكد من تشغيل الخادم.', 'error');
        } else {
            showMessage(`حدث خطأ أثناء حفظ الصور محلياً: ${error.message}`, 'error');
        }
    }
}

// وظيفة لتحميل جميع صور المنتجات المعتمدة
function downloadAllApprovedImages() {
    const approvedProducts = products.filter(p => p.status === 'approved');
    
    if (approvedProducts.length === 0) {
        showMessage('لا توجد منتجات معتمدة للتحميل', 'error');
        return;
    }
    
    const confirmDownload = confirm(`هل تريد تحميل صور جميع المنتجات المعتمدة؟ (${approvedProducts.length} منتج)`);
    
    if (confirmDownload) {
        showMessage(`بدء تحميل صور ${approvedProducts.length} منتج معتمد...`, 'info');
        
        approvedProducts.forEach((product, index) => {
            setTimeout(() => {
                downloadProductImages(product);
            }, index * 1000); // تأخير ثانية واحدة بين كل منتج
        });
    }
}

function toggleApproval(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        product.status = product.status === 'approved' ? 'pending' : 'approved';
        saveProducts();
        loadProducts();
        showMessage(`تم ${product.status === 'approved' ? 'اعتماد' : 'إلغاء اعتماد'} المنتج`, 'success');
    }
}

function deleteProduct(productId) {
    console.log('Delete function called with ID:', productId);
    console.log('Current products:', products);
    
    if (!productId) {
        console.error('Product ID is missing');
        showMessage('خطأ: معرف المنتج غير موجود', 'error');
        return;
    }
    
    const productExists = products.find(p => p.id === productId);
    if (!productExists) {
        console.error('Product not found with ID:', productId);
        showMessage('خطأ: المنتج غير موجود', 'error');
        return;
    }
    
    if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
        console.log('User confirmed deletion');
        const originalLength = products.length;
        products = products.filter(p => p.id !== productId);
        console.log('Products after filter:', products);
        console.log('Length changed from', originalLength, 'to', products.length);
        
        saveProducts();
        loadProducts();
        showMessage('تم حذف المنتج بنجاح', 'success');
    } else {
        console.log('User cancelled deletion');
    }
}

function moveToSeason(productId) {
    const product = products.find(p => p.id === productId);
    if (product && Object.keys(seasons).length > 0) {
        // For demo, assign to first season
        const firstSeason = Object.keys(seasons)[0];
        seasons[firstSeason].push({...product});
        localStorage.setItem('seasons', JSON.stringify(seasons));
        loadSeasons();
        showMessage('تم نقل المنتج إلى المواسم', 'success');
    } else {
        showMessage('لا توجد مواسم متاحة', 'error');
    }
}

// Seasonal Products Functions
function loadSeasons() {
    updateSeasonSelect();
    displaySeasonalProducts();
}

function updateSeasonSelect() {
    if (!seasonSelect) return;
    
    seasonSelect.innerHTML = '<option value="">اختر الموسم</option>';
    
    Object.keys(seasons).forEach(seasonName => {
        const option = document.createElement('option');
        option.value = seasonName;
        option.textContent = seasonName;
        seasonSelect.appendChild(option);
    });
}

function displaySeasonalProducts(selectedSeason = null) {
    if (!seasonProductsGrid) return;
    
    seasonProductsGrid.innerHTML = '';
    
    if (selectedSeason) {
        const seasonProducts = seasons[selectedSeason] || [];
        if (seasonProducts.length === 0) {
            seasonProductsGrid.innerHTML = '<div class="no-products">لا توجد منتجات في هذا الموسم</div>';
            return;
        }
        
        seasonProducts.forEach(product => {
            const productCard = createSeasonalProductCard(product, selectedSeason);
            seasonProductsGrid.appendChild(productCard);
        });
    } else {
        // Display all seasons
        Object.keys(seasons).forEach(seasonName => {
            if (seasons[seasonName].length > 0) {
                const seasonSection = document.createElement('div');
                seasonSection.className = 'season-section';
                seasonSection.innerHTML = `
                    <h3 class="season-title">${seasonName}</h3>
                    <div class="modern-grid"></div>
                `;
                
                const seasonProductsContainer = seasonSection.querySelector('.modern-grid');
                seasons[seasonName].forEach(product => {
                    const productCard = createSeasonalProductCard(product, seasonName);
                    seasonProductsContainer.appendChild(productCard);
                });
                
                seasonProductsGrid.appendChild(seasonSection);
            }
        });
        
        if (seasonProductsGrid.children.length === 0) {
            seasonProductsGrid.innerHTML = '<div class="no-products">لا توجد منتجات موسمية</div>';
        }
    }
}

function createSeasonalProductCard(product, seasonName) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    card.innerHTML = `
        <div class="product-image">
            <img src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300x200?text=صورة+غير+متاحة'">
            <div class="season-badge">${seasonName}</div>
            <div class="status-badge ${product.status === 'approved' ? 'status-approved' : 'status-pending'}">
                ${getStatusText(product.status)}
            </div>
        </div>
        <div class="product-info">
            <h3 class="product-name">${product.name}</h3>
            <p class="product-description">${product.description}</p>
            <div class="product-actions">
                <button class="btn-small btn-primary" onclick="openProductUrl('${product.url}')">
                    <i class="fas fa-eye"></i> عرض
                </button>
                <button class="btn-small btn-danger" onclick="removeFromSeason('${product.id}', '${seasonName}')">
                    <i class="fas fa-times"></i> إزالة
                </button>
            </div>
        </div>
    `;
    
    return card;
}

function filterSeasonalProducts(seasonName) {
    displaySeasonalProducts(seasonName);
}

// Add new season
function addNewSeason(seasonName) {
    if (!seasons[seasonName]) {
        seasons[seasonName] = [];
        localStorage.setItem('seasons', JSON.stringify(seasons));
        updateSeasonSelect();
        showMessage('تم إضافة الموسم بنجاح', 'success');
    } else {
        showMessage('هذا الموسم موجود بالفعل', 'error');
    }
}

function removeFromSeason(productId, seasonName) {
    if (seasons[seasonName]) {
        seasons[seasonName] = seasons[seasonName].filter(p => p.id !== productId);
        localStorage.setItem('seasons', JSON.stringify(seasons));
        displaySeasonalProducts();
        showMessage('تم إزالة المنتج من الموسم', 'success');
    }
}

// Season Management
function saveSeason() {
    const nameInput = document.getElementById('season-name');
    const dateInput = document.getElementById('season-date');
    const tagInput = document.getElementById('season-tag');
    const seasonModal = document.getElementById('season-modal');
    
    if (!nameInput || !dateInput || !tagInput) return;
    
    const name = nameInput.value.trim();
    const date = dateInput.value;
    const tag = tagInput.value.trim();
    
    if (!name || !date || !tag) {
        showMessage('يرجى ملء جميع حقول الموسم', 'error');
        return;
    }
    
    // Add new season to seasons object
    seasons[name] = [];
    localStorage.setItem('seasons', JSON.stringify(seasons));
    
    // Reset form
    nameInput.value = '';
    dateInput.value = '';
    tagInput.value = '';
    
    if (seasonModal) {
        seasonModal.style.display = 'none';
    }
    
    updateSeasonSelect();
    showMessage('تم إضافة الموسم بنجاح!', 'success');
}

// Utility Functions
function saveProducts() {
    console.log('Saving products to localStorage:', products);
    try {
        localStorage.setItem('products', JSON.stringify(products));
        console.log('Products saved successfully');
        
        // Verify save
        const saved = JSON.parse(localStorage.getItem('products'));
        console.log('Verification - products in localStorage:', saved);
    } catch (error) {
        console.error('Error saving products:', error);
        showMessage('خطأ في حفظ البيانات', 'error');
    }
}

function showMessage(message, type) {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    // Insert at the top of the body or active section
    const activeSection = document.querySelector('.content-section.active') || document.body;
    if (activeSection === document.body) {
        document.body.appendChild(messageDiv);
    } else {
        activeSection.insertBefore(messageDiv, activeSection.firstChild);
    }
    
    // Show message with animation
    setTimeout(() => {
        messageDiv.classList.add('show');
    }, 100);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        messageDiv.classList.remove('show');
        setTimeout(() => {
            messageDiv.remove();
        }, 300);
    }, 3000);
}

// Add CSS for season badge
const style = document.createElement('style');
style.textContent = `
    .season-badge {
        position: absolute;
        top: 10px;
        right: 10px;
        background: rgba(102, 126, 234, 0.9);
        color: white;
        padding: 0.3rem 0.8rem;
        border-radius: 15px;
        font-size: 0.8rem;
        font-weight: 500;
    }
    
    .product-image {
        position: relative;
    }
    
    .no-products {
        text-align: center;
        padding: 3rem;
        color: #666;
        font-size: 1.1rem;
    }
`;
document.head.appendChild(style);

// Demo Data
function loadDemoData() {
    const demoProducts = [
        {
            id: '1',
            name: 'فستان صيفي أنيق',
            description: 'فستان صيفي مريح ومناسب للمناسبات اليومية، مصنوع من قماش قطني عالي الجودة',
            url: 'https://example.com/dress1',
            image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=300&h=200&fit=crop',
            status: 'pending',
            approved: false,
            driveLink: 'https://drive.google.com/drive/folders/demo1',
            dateAdded: new Date().toLocaleDateString('ar-SA')
        },
        {
            id: '2',
            name: 'حقيبة يد عصرية',
            description: 'حقيبة يد أنيقة مناسبة للعمل والمناسبات الرسمية، مصنوعة من الجلد الطبيعي',
            url: 'https://example.com/bag1',
            image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=300&h=200&fit=crop',
            status: 'approved',
            approved: true,
            driveLink: 'https://drive.google.com/drive/folders/demo2',
            dateAdded: new Date().toLocaleDateString('ar-SA')
        },
        {
            id: '3',
            name: 'حذاء رياضي مريح',
            description: 'حذاء رياضي عالي الجودة مناسب للجري والأنشطة الرياضية المختلفة',
            url: 'https://example.com/shoes1',
            image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&h=200&fit=crop',
            status: 'pending',
            approved: false,
            driveLink: 'https://drive.google.com/drive/folders/demo3',
            dateAdded: new Date().toLocaleDateString('ar-SA')
        },
        {
            id: '4',
            name: 'ساعة ذكية متطورة',
            description: 'ساعة ذكية بتقنيات متقدمة لتتبع الصحة واللياقة البدنية',
            url: 'https://example.com/watch1',
            image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&h=200&fit=crop',
            status: 'approved',
            approved: true,
            driveLink: 'https://drive.google.com/drive/folders/demo4',
            dateAdded: new Date().toLocaleDateString('ar-SA')
        }
    ];
    
    products.push(...demoProducts);
    saveProducts();
    
    // Add some seasonal products
    seasons['ربيع 2024'].push({
        ...demoProducts[0],
        id: 'seasonal-1'
    });
    
    seasons['صيف 2024'].push({
        ...demoProducts[1],
        id: 'seasonal-2'
    });
    
    seasons['خريف 2024'].push({
        ...demoProducts[2],
        id: 'seasonal-3'
    });
    
    localStorage.setItem('seasons', JSON.stringify(seasons));
}