from datetime import datetime

from airflow import DAG
from airflow.operators.python import PythonOperator

from data_pipeline.jobs.ingest_wearables import run as ingest_wearables
from data_pipeline.jobs.ingest_calendar import run as ingest_calendar

with DAG(
    dag_id="stress_signal_pipeline",
    schedule_interval="@hourly",
    start_date=datetime(2025, 1, 1),
    catchup=False,
    tags=["healthsynq", "wellness"],
) as dag:
    ingest_wearables_task = PythonOperator(
        task_id="ingest_wearables",
        python_callable=ingest_wearables,
    )

    ingest_calendar_task = PythonOperator(
        task_id="ingest_calendar",
        python_callable=ingest_calendar,
    )

    ingest_wearables_task >> ingest_calendar_task
