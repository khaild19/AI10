import sqlite3
import hashlib
import os
from datetime import datetime
import json

class Database:
    def __init__(self, db_path='app.db'):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """إنشاء قاعدة البيانات والجداول"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # جدول المستخدمين
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                is_verified BOOLEAN DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                is_active BOOLEAN DEFAULT 1
            )
        ''')
        
        # جدول المنتجات
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                url TEXT,
                description TEXT,
                images TEXT,  -- JSON array of image URLs
                status TEXT DEFAULT 'pending',
                season TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        ''')
        
        # جدول المواسم
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS seasons (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        ''')
        
        # جدول كودات التحقق
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS verification_codes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL,
                code TEXT NOT NULL,
                expires_at TIMESTAMP NOT NULL,
                used BOOLEAN DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        conn.commit()
        conn.close()
        
        # إنشاء مستخدم افتراضي
        self.create_default_user()
    
    def create_default_user(self):
        """إنشاء مستخدم افتراضي للاختبار"""
        try:
            self.create_user('admin', 'admin@10ai.com', 'admin123')
        except:
            pass  # المستخدم موجود بالفعل
    
    def hash_password(self, password):
        """تشفير كلمة المرور"""
        return hashlib.sha256(password.encode()).hexdigest()
    
    def create_user(self, username, email, password):
        """إنشاء مستخدم جديد"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        password_hash = self.hash_password(password)
        
        try:
            cursor.execute('''
                INSERT INTO users (username, email, password_hash)
                VALUES (?, ?, ?)
            ''', (username, email, password_hash))
            
            user_id = cursor.lastrowid
            conn.commit()
            conn.close()
            return user_id
        except sqlite3.IntegrityError:
            conn.close()
            raise ValueError('اسم المستخدم أو البريد الإلكتروني موجود بالفعل')
    
    def authenticate_user(self, username, password):
        """التحقق من بيانات المستخدم"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        password_hash = self.hash_password(password)
        
        cursor.execute('''
            SELECT id, username, email FROM users 
            WHERE username = ? AND password_hash = ? AND is_active = 1
        ''', (username, password_hash))
        
        user = cursor.fetchone()
        conn.close()
        
        if user:
            return {
                'id': user[0],
                'username': user[1],
                'email': user[2]
            }
        return None
    
    def get_user_by_id(self, user_id):
        """الحصول على بيانات المستخدم بالمعرف"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, username, email FROM users 
            WHERE id = ? AND is_active = 1
        ''', (user_id,))
        
        user = cursor.fetchone()
        conn.close()
        
        if user:
            return {
                'id': user[0],
                'username': user[1],
                'email': user[2]
            }
        return None
    
    def create_product(self, user_id, name, url=None, description=None, images=None, status='pending', season=None):
        """إنشاء منتج جديد"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        images_json = json.dumps(images) if images else None
        
        cursor.execute('''
            INSERT INTO products (user_id, name, url, description, images, status, season)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (user_id, name, url, description, images_json, status, season))
        
        product_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return product_id
    
    def get_user_products(self, user_id):
        """الحصول على منتجات المستخدم"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, name, url, description, images, status, season, created_at
            FROM products 
            WHERE user_id = ?
            ORDER BY created_at DESC
        ''', (user_id,))
        
        products = []
        for row in cursor.fetchall():
            images = json.loads(row[4]) if row[4] else []
            products.append({
                'id': row[0],
                'name': row[1],
                'url': row[2],
                'description': row[3],
                'image': images,  # للتوافق مع الكود الحالي
                'images': images,
                'status': row[5],
                'season': row[6],
                'created_at': row[7]
            })
        
        conn.close()
        return products
    
    def update_product(self, product_id, user_id, **kwargs):
        """تحديث منتج"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # التحقق من ملكية المنتج
        cursor.execute('SELECT user_id FROM products WHERE id = ?', (product_id,))
        result = cursor.fetchone()
        
        if not result or result[0] != user_id:
            conn.close()
            raise ValueError('غير مسموح بتعديل هذا المنتج')
        
        # تحديث الحقول المطلوبة
        update_fields = []
        values = []
        
        for key, value in kwargs.items():
            if key == 'images':
                value = json.dumps(value)
            update_fields.append(f'{key} = ?')
            values.append(value)
        
        if update_fields:
            update_fields.append('updated_at = CURRENT_TIMESTAMP')
            values.append(product_id)
            
            query = f"UPDATE products SET {', '.join(update_fields)} WHERE id = ?"
            cursor.execute(query, values)
        
        conn.commit()
        conn.close()
    
    def delete_product(self, product_id, user_id):
        """حذف منتج"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('DELETE FROM products WHERE id = ? AND user_id = ?', (product_id, user_id))
        deleted = cursor.rowcount > 0
        
        conn.commit()
        conn.close()
        return deleted
    
    def get_user_seasons(self, user_id):
        """الحصول على مواسم المستخدم"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT DISTINCT season FROM products 
            WHERE user_id = ? AND season IS NOT NULL
            ORDER BY season
        ''', (user_id,))
        
        seasons = [row[0] for row in cursor.fetchall()]
        conn.close()
        return seasons
    
    def create_verification_code(self, email, code, expires_at):
        """إنشاء كود تحقق جديد"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # حذف الكودات القديمة لنفس الإيميل
        cursor.execute('DELETE FROM verification_codes WHERE email = ?', (email,))
        
        cursor.execute('''
            INSERT INTO verification_codes (email, code, expires_at)
            VALUES (?, ?, ?)
        ''', (email, code, expires_at))
        
        conn.commit()
        conn.close()
    
    def verify_code(self, email, code):
        """التحقق من كود التحقق"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id FROM verification_codes 
            WHERE email = ? AND code = ? AND used = 0 AND expires_at > datetime('now')
        ''', (email, code))
        
        result = cursor.fetchone()
        
        if result:
            # تحديد الكود كمستخدم
            cursor.execute('UPDATE verification_codes SET used = 1 WHERE id = ?', (result[0],))
            # تحديث حالة التحقق للمستخدم
            cursor.execute('UPDATE users SET is_verified = 1 WHERE email = ?', (email,))
            conn.commit()
            conn.close()
            return True
        
        conn.close()
        return False
    
    def is_user_verified(self, email):
        """التحقق من حالة تحقق المستخدم"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('SELECT is_verified FROM users WHERE email = ?', (email,))
        result = cursor.fetchone()
        
        conn.close()
        return result[0] if result else False