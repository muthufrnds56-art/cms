import os
from flask import Flask, render_template, request, redirect, session
from pymongo import MongoClient
from pymongo.errors import ConfigurationError
from flask_bcrypt import Bcrypt
from bson.objectid import ObjectId
from bson.errors import InvalidId
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "supersecretkey")
bcrypt = Bcrypt(app)

# MongoDB setup
mongo_uri = os.environ.get("MONGO_URI", "mongodb://localhost:27017/")
client = MongoClient(mongo_uri)
db_name = os.environ.get("MONGO_DB")
if db_name:
    db = client[db_name]
else:
    try:
        db = client.get_default_database()
    except ConfigurationError:
        db = client.complaint_db
users = db.users

ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "giri")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "giri")


# ===== Health check =====
@app.route('/health')
def health():
    return {"status": "ok"}, 200


@app.route('/favicon.ico')
def favicon():
    return '', 204


def parse_object_id(value):
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        return None


# ===== Redirect root to login =====
@app.route('/')
def home():
    return redirect('/login')

# ===== Signup route =====
@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        name = request.form.get('name', '').strip()
        phone = request.form.get('phone', '').strip()
        email = request.form.get('email', '').strip()
        raw_password = request.form.get('password', '')
        gender = request.form.get('gender', '').strip()

        if not name or not phone or not raw_password or not gender:
            return render_template('user/signup.html', error="Please fill in all required fields."), 400

        if users.find_one({'phone': phone}):
            return render_template('user/signup.html', error="Phone number is already registered!"), 400

        if email and users.find_one({'email': email}):
            return render_template('user/signup.html', error="Email already exists!"), 400

        password = bcrypt.generate_password_hash(raw_password).decode('utf-8')

        users.insert_one({
            'name': name,
            'phone': phone,
            'email': email,
            'password': password,
            'gender': gender
        })
        return redirect('/login')

    return render_template('user/signup.html')

# ===== Login route =====
@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        phone = request.form.get('phone', '').strip()
        password = request.form.get('password', '')
        user = users.find_one({'phone': phone})

        if user and bcrypt.check_password_hash(user['password'], password):
            session['user'] = str(user['_id'])
            return redirect('/dashboard')
        return render_template('user/login.html', error="Invalid phone number or password!"), 401

    return render_template('user/login.html')

# ===== User Logout =====
@app.route('/logout')
def logout():
    session.pop('user', None)
    return redirect('/login')

# ===== Dashboard =====
@app.route('/dashboard')
def dashboard():
    if 'user' not in session:
        return redirect('/login')

    user_id = session['user']
    oid = parse_object_id(user_id)
    user = db.users.find_one({'_id': oid}) if oid else None
    if not user:
        session.pop('user', None)
        return redirect('/login')

    # Get all complaints for this user
    complaints = list(db.complaints.find({'user_id': user_id}).sort('_id', -1))
    for c in complaints:
        c['_id'] = str(c['_id'])
        if 'date' not in c:
            c['date'] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        if 'status' not in c:
            c['status'] = 'Pending'

    return render_template('user/dashboard.html', user=user, complaints=complaints)

@app.route('/submit_complaint', methods=['POST'])
def submit_complaint():
    if 'user' not in session:
        return redirect('/login')

    complaint_type = request.form.get('type', '').strip()
    if complaint_type == "Other":
        other_type = request.form.get('other_type', '').strip()
        complaint_type = other_type if other_type else "Other"

    complaint_data = {
        'user_id': session['user'],
        'name': request.form.get('name', '').strip(),
        'mobile': request.form.get('mobile', '').strip(),
        'age': request.form.get('age', '').strip(),
        'email': request.form.get('email', '').strip(),
        'type': complaint_type,
        'date': datetime.now().strftime("%Y-%m-%d"),
        'time': datetime.now().strftime("%H:%M:%S"),
        'status': 'Pending'
    }

    result = db.complaints.insert_one(complaint_data)

    # redirect to receipt page
    return redirect(f"/complaint_receipt/{result.inserted_id}")

@app.route('/complaint_receipt/<complaint_id>')
def complaint_receipt(complaint_id):
    if 'user' not in session:
        return redirect('/login')

    oid = parse_object_id(complaint_id)
    if not oid:
        return "Complaint not found", 404

    complaint = db.complaints.find_one({'_id': oid, 'user_id': session['user']})

    if not complaint:
        return "Complaint not found", 404

    complaint['_id'] = str(complaint['_id'])
    return render_template('user/complaint_receipt.html', complaint=complaint)

@app.route('/complaint_history')
def complaint_history():
    if 'user' not in session:
        return redirect('/login')

    user_id = session['user']
    complaints = list(
        db.complaints.find({'user_id': user_id}).sort('_id', -1)
    )

    for c in complaints:
        c['_id'] = str(c['_id'])
        if 'status' not in c:
            c['status'] = 'Pending'

    return render_template(
        'user/complaint_history.html',
        complaints=complaints
    )


# ===== Admin Login =====
@app.route('/admin', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '')

        # Admin credentials from environment variables (with local defaults)
        if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
            session['admin'] = True
            return redirect('/admin_dashboard')
        return render_template('admin/login.html', error="Invalid admin credentials!"), 401

    return render_template('admin/login.html')

@app.route('/admin_dashboard')
def admin_dashboard():
    if 'admin' not in session:
        return redirect('/admin')

    today = datetime.now().strftime("%Y-%m-%d")
    complaints = list(db.complaints.find({'date': today}).sort('_id', -1))
    for c in complaints:
        c['_id'] = str(c['_id'])
        if 'status' not in c:
            c['status'] = 'Pending'

    return render_template('admin/dashboard.html', complaints=complaints)

# Admin mark complaint as solved
@app.route('/admin_complaint_solved/<complaint_id>')
def admin_complaint_solved(complaint_id):
    if 'admin' not in session:
        return redirect('/admin')

    oid = parse_object_id(complaint_id)
    if not oid:
        return "Complaint not found", 404

    complaint = db.complaints.find_one({'_id': oid})
    if not complaint:
        return "Complaint not found", 404

    db.complaints.update_one(
        {'_id': oid},
        {'$set': {'status': 'Solved'}}
    )
    complaint['status'] = 'Solved'
    complaint['_id'] = str(complaint['_id'])
    return render_template('admin/complaint_receipt.html', complaint=complaint)

# Admin page for all solved complaints
@app.route('/admin_solved')
def admin_solved():
    if 'admin' not in session:
        return redirect('/admin')

    complaints = list(db.complaints.find({'status': 'Solved'}).sort('_id', -1))
    for c in complaints:
        c['_id'] = str(c['_id'])

    return render_template('admin/admin_solved.html', complaints=complaints)

@app.route('/admin_mark_solved/<complaint_id>')
def admin_mark_solved(complaint_id):
    if 'admin' not in session:
        return redirect('/admin')

    oid = parse_object_id(complaint_id)
    if not oid:
        return "Complaint not found", 404

    result = db.complaints.update_one(
        {'_id': oid},
        {'$set': {'status': 'Solved'}}
    )
    if result.matched_count == 0:
        return "Complaint not found", 404

    # After solving → go to solved page
    return redirect('/admin_solved')


# Admin - All Unsolved complaints
@app.route('/admin_unsolved')
def admin_unsolved():
    if 'admin' not in session:
        return redirect('/admin')

    complaints = list(db.complaints.find({'status': {'$ne': 'Solved'}}).sort('_id', -1))
    for c in complaints:
        c['_id'] = str(c['_id'])
        if 'status' not in c:
            c['status'] = 'Pending'

    return render_template('admin/admin_unsolved.html', complaints=complaints)

# Admin logout
@app.route('/admin_logout')
def admin_logout():
    session.pop('admin', None)
    return redirect('/admin')
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug)
