import os
import uuid
from flask import Blueprint, render_template, request, redirect, url_for, flash, current_app
from PIL import Image
from models import db, Child

children_bp = Blueprint("children", __name__, url_prefix="/children")

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def save_photo(file):
    ext = file.filename.rsplit(".", 1)[1].lower()
    filename = f"{uuid.uuid4().hex}.{ext}"
    upload_folder = current_app.config["UPLOAD_FOLDER"]
    filepath = os.path.join(upload_folder, filename)

    img = Image.open(file)
    img.thumbnail((400, 400))
    img.save(filepath)
    return filename


@children_bp.route("/")
def list_children():
    children = Child.query.order_by(Child.name).all()
    return render_template("children/list.html", children=children)


@children_bp.route("/add", methods=["GET", "POST"])
def add_child():
    if request.method == "POST":
        name = request.form.get("name", "").strip()
        if not name:
            flash("שם הילד הוא שדה חובה.", "danger")
            return render_template("children/form.html", child=None)

        photo_filename = None
        file = request.files.get("photo")
        if file and file.filename and allowed_file(file.filename):
            photo_filename = save_photo(file)

        child = Child(name=name, photo_filename=photo_filename)
        db.session.add(child)
        db.session.commit()
        flash(f"{name} נוסף/ה בהצלחה!", "success")
        return redirect(url_for("children.list_children"))

    return render_template("children/form.html", child=None)


@children_bp.route("/<int:child_id>/edit", methods=["GET", "POST"])
def edit_child(child_id):
    child = Child.query.get_or_404(child_id)

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        if not name:
            flash("שם הילד הוא שדה חובה.", "danger")
            return render_template("children/form.html", child=child)

        child.name = name

        file = request.files.get("photo")
        if file and file.filename and allowed_file(file.filename):
            # Delete old photo
            if child.photo_filename:
                old_path = os.path.join(current_app.config["UPLOAD_FOLDER"], child.photo_filename)
                if os.path.exists(old_path):
                    os.remove(old_path)
            child.photo_filename = save_photo(file)

        db.session.commit()
        flash(f"הפרטים של {name} עודכנו.", "success")
        return redirect(url_for("children.list_children"))

    return render_template("children/form.html", child=child)


@children_bp.route("/<int:child_id>/delete", methods=["POST"])
def delete_child(child_id):
    child = Child.query.get_or_404(child_id)
    if child.photo_filename:
        photo_path = os.path.join(current_app.config["UPLOAD_FOLDER"], child.photo_filename)
        if os.path.exists(photo_path):
            os.remove(photo_path)
    name = child.name
    db.session.delete(child)
    db.session.commit()
    flash(f"{name} הוסר/ה.", "info")
    return redirect(url_for("children.list_children"))
