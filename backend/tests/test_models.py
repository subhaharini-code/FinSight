"""SQLAlchemy 2.0 model relationship, constraint, cascade, and nullable tests (SQLite)."""

from decimal import Decimal
import pytest
from sqlalchemy.exc import IntegrityError

from app.core.security import hash_password
from app.models import (
    BalanceSheet,
    CashFlowStatement,
    Company,
    FinancialYear,
    IncomeStatement,
    ReportMetadata,
    SavedScenario,
    User,
)


def _create_user(db, email="analyst@finsight.demo", name="Ananya Deshmukh"):
    user = User(name=name, email=email, hashed_password=hash_password("StrongPass123!"))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def test_unique_user_email_constraint(db_session):
    _create_user(db_session, email="dup@finsight.demo")
    dup = User(name="Other", email="dup@finsight.demo", hashed_password=hash_password("OtherPass123!"))
    db_session.add(dup)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_full_hierarchy_relationships_and_nullable_values(db_session):
    user = _create_user(db_session)
    company = Company(
        owner_user_id=user.id,
        name="Aurum Precision Industries Ltd.",
        industry="Industrial Manufacturing",
        description="Illustrative test entity",
    )
    db_session.add(company)
    db_session.commit()

    fy = FinancialYear(company_id=company.id, fiscal_year="FY 2025–26", currency="INR_CR")
    db_session.add(fy)
    db_session.commit()

    # Mix actual ZERO (0.0000), positive values, and NULL (missing) — verify NONE coerce to 0!
    inc = IncomeStatement(
        financial_year_id=fy.id,
        revenue=Decimal("248.6000"),
        cogs=Decimal("125.8000"),
        other_operating_income=None,  # explicitly missing!
        operating_expenses=Decimal("0.0000"),  # explicitly zero!
    )
    bal = BalanceSheet(financial_year_id=fy.id, cash_and_equivalents=Decimal("28.9000"), inventory=None)
    cf = CashFlowStatement(financial_year_id=fy.id, opening_cash=Decimal("21.9000"), closing_cash=None)
    scn = SavedScenario(
        owner_user_id=user.id,
        company_id=company.id,
        base_fiscal_year="FY 2025–26",
        name="Base Test",
        assumptions_json={"revenueGrowthPct": 0},
    )
    rep = ReportMetadata(
        owner_user_id=user.id,
        company_id=company.id,
        fiscal_year="FY 2025–26",
        report_type="credit-risk",
        filename="FinSight_Aurum_FY2025-26_RiskReport.pdf",
    )

    db_session.add_all([inc, bal, cf, scn, rep])
    db_session.commit()

    db_session.refresh(user)
    db_session.refresh(fy)

    assert len(user.companies) == 1
    assert fy.income_statement.revenue == Decimal("248.6000")
    assert fy.income_statement.other_operating_income is None
    assert fy.income_statement.operating_expenses == Decimal("0.0000")
    assert fy.balance_sheet.inventory is None
    assert fy.cash_flow_statement.closing_cash is None
    assert len(company.saved_scenarios) == 1
    assert len(company.reports) == 1


def test_unique_financial_year_per_company(db_session):
    user = _create_user(db_session, email="fytest@finsight.demo")
    c1 = Company(owner_user_id=user.id, name="Co One", industry="IT")
    c2 = Company(owner_user_id=user.id, name="Co Two", industry="IT")
    db_session.add_all([c1, c2])
    db_session.commit()

    # Same FY allowed on DIFFERENT companies
    db_session.add(FinancialYear(company_id=c1.id, fiscal_year="FY 2025–26"))
    db_session.add(FinancialYear(company_id=c2.id, fiscal_year="FY 2025–26"))
    db_session.commit()

    # Duplicate FY on SAME company must fail!
    db_session.add(FinancialYear(company_id=c1.id, fiscal_year="FY 2025–26"))
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_unique_one_statement_per_financial_year(db_session):
    user = _create_user(db_session, email="onetoone@finsight.demo")
    company = Company(owner_user_id=user.id, name="Solo Co", industry="Manufacturing")
    db_session.add(company)
    db_session.commit()
    fy = FinancialYear(company_id=company.id, fiscal_year="FY 2025–26")
    db_session.add(fy)
    db_session.commit()

    db_session.add(IncomeStatement(financial_year_id=fy.id, revenue=Decimal("100")))
    db_session.commit()
    db_session.add(IncomeStatement(financial_year_id=fy.id, revenue=Decimal("200")))
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_cascade_delete_user_removes_children(db_session):
    user = _create_user(db_session, email="cascade@finsight.demo")
    company = Company(owner_user_id=user.id, name="Cascade Co", industry="Logistics")
    db_session.add(company)
    db_session.commit()
    fy = FinancialYear(company_id=company.id, fiscal_year="FY 2025–26")
    db_session.add(fy)
    db_session.commit()
    db_session.add(IncomeStatement(financial_year_id=fy.id, revenue=Decimal("50")))
    db_session.commit()

    db_session.delete(user)
    db_session.commit()

    assert db_session.query(Company).count() == 0
    assert db_session.query(FinancialYear).count() == 0
    assert db_session.query(IncomeStatement).count() == 0
