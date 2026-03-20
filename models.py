from datetime import date, timedelta
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class Child(db.Model):
    __tablename__ = "children"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    photo_filename = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.Date, default=date.today)

    records = db.relationship("BrushRecord", backref="child", lazy=True, cascade="all, delete-orphan")

    def calculate_streak(self):
        """Return the current consecutive complete-day streak (morning + evening both required)."""
        complete_days = set(
            r.date for r in self.records
            if _is_complete_day(r.child_id, r.date)
        )

        today = date.today()
        # Don't penalise an in-progress day — start counting from yesterday
        # if today is not yet complete
        check_day = today if today in complete_days else today - timedelta(days=1)

        streak = 0
        while check_day in complete_days:
            streak += 1
            check_day -= timedelta(days=1)
        return streak

    def today_records(self):
        today = date.today()
        return {r.time_of_day for r in self.records if r.date == today}


def _is_complete_day(child_id, d):
    """True if both morning and evening records exist for this child on date d."""
    count = BrushRecord.query.filter_by(child_id=child_id, date=d).count()
    return count >= 2


class BrushRecord(db.Model):
    __tablename__ = "brush_records"

    id = db.Column(db.Integer, primary_key=True)
    child_id = db.Column(db.Integer, db.ForeignKey("children.id"), nullable=False)
    date = db.Column(db.Date, nullable=False, default=date.today)
    time_of_day = db.Column(db.String(10), nullable=False)  # 'morning' or 'evening'

    __table_args__ = (
        db.UniqueConstraint("child_id", "date", "time_of_day", name="uq_child_date_time"),
    )
