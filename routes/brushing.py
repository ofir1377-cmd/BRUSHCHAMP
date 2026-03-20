from datetime import date, timedelta
from flask import Blueprint, render_template, request, jsonify, abort
from sqlalchemy.exc import IntegrityError
from models import db, Child, BrushRecord, _is_complete_day

brushing_bp = Blueprint("brushing", __name__)


@brushing_bp.route("/log", methods=["GET"])
def log_page():
    children = Child.query.order_by(Child.name).all()
    today = date.today()
    today_str = today.isoformat()

    today_map = {}
    for child in children:
        today_map[child.id] = {r.time_of_day for r in child.records if r.date == today}

    return render_template("brushing/log.html", children=children, today=today_str, today_map=today_map)


@brushing_bp.route("/log", methods=["POST"])
def log_brush():
    data = request.get_json()
    if not data:
        abort(400)

    child_id = data.get("child_id")
    time_of_day = data.get("time_of_day")
    date_str = data.get("date", date.today().isoformat())

    if not child_id or time_of_day not in ("morning", "evening"):
        return jsonify({"error": "נתונים שגויים"}), 400

    child = Child.query.get(child_id)
    if not child:
        return jsonify({"error": "ילד לא נמצא"}), 404

    try:
        record_date = date.fromisoformat(date_str)
    except ValueError:
        return jsonify({"error": "תאריך שגוי"}), 400

    # Toggle: if record exists, delete it (un-log)
    existing = BrushRecord.query.filter_by(
        child_id=child_id, date=record_date, time_of_day=time_of_day
    ).first()

    if existing:
        db.session.delete(existing)
        db.session.commit()
        action = "removed"
    else:
        record = BrushRecord(child_id=child_id, date=record_date, time_of_day=time_of_day)
        db.session.add(record)
        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            return jsonify({"error": "כבר קיים דיווח"}), 409
        action = "added"

    streak = child.calculate_streak()
    today_records = {r.time_of_day for r in child.records if r.date == date.today()}

    return jsonify({
        "action": action,
        "streak": streak,
        "today_records": list(today_records),
    })


@brushing_bp.route("/api/stats")
def api_stats():
    """Return last 14 days of brushing data for Chart.js."""
    today = date.today()
    days = [today - timedelta(days=i) for i in range(13, -1, -1)]
    day_labels = [d.isoformat() for d in days]

    children = Child.query.order_by(Child.name).all()

    datasets = []
    for child in children:
        record_map = {}
        for r in child.records:
            key = r.date.isoformat()
            record_map.setdefault(key, set()).add(r.time_of_day)

        data_points = []
        for d in days:
            key = d.isoformat()
            times = record_map.get(key, set())
            if "morning" in times and "evening" in times:
                data_points.append(2)   # complete
            elif times:
                data_points.append(1)   # partial
            else:
                data_points.append(0)   # none

        datasets.append({
            "child_id": child.id,
            "name": child.name,
            "photo": child.photo_filename,
            "streak": child.calculate_streak(),
            "data": data_points,
        })

    return jsonify({"labels": day_labels, "datasets": datasets})


@brushing_bp.route("/")
def index():
    children = Child.query.order_by(Child.name).all()
    streaks = {child.id: child.calculate_streak() for child in children}
    today_map = {child.id: child.today_records() for child in children}
    return render_template("index.html", children=children, streaks=streaks, today_map=today_map)
