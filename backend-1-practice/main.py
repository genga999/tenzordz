from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, time


@dataclass(frozen=True)
class Master:
    master_id: int
    name: str


@dataclass(frozen=True)
class Service:
    service_id: int
    name: str


@dataclass(frozen=True)
class Appoinment:
    appointment_id: int
    client_name: str
    master_id: int
    service_id: int
    time: str


masters = [
    Master(master_id=1, name="Анна"),
    Master(master_id=2, name="Ольга"),
]

services = [
    Service(service_id=1, name="Стрижка"),
    Service(service_id=2, name="Окрашивание"),
]

appointments: list[Appoinment] = []


WORK_START = time(hour=8, minute=0)
WORK_END = time(hour=20, minute=0)


def get_master(master_id: int) -> Master | None:
    return next((master for master in masters if master.master_id == master_id), None)


def get_service(service_id: int) -> Service | None:
    return next((service for service in services if service.service_id == service_id), None)


def _parse_time(value: str) -> time | None:
    try:
        return datetime.strptime(value, "%H:%M").time()
    except ValueError:
        return None


def _is_valid_time(value: str) -> bool:
    appointment_time = _parse_time(value)
    if appointment_time is None:
        return False
    return WORK_START <= appointment_time <= WORK_END


def create_appointment(
    client_name: str,
    master_id: int,
    service_id: int,
    time_value: str,
) -> Appoinment | None:
    if not client_name.strip() or not time_value.strip():
        return None

    master = get_master(master_id)
    service = get_service(service_id)
    if master is None or service is None:
        return None

    if not _is_valid_time(time_value):
        return None

    appointment = Appoinment(
        appointment_id=len(appointments) + 1,
        client_name=client_name,
        master_id=master.master_id,
        service_id=service.service_id,
        time=time_value,
    )
    appointments.append(appointment)
    return appointment


def print_appointments() -> None:
    print("Список записей:")
    for appointment in appointments:
        print(appointment.client_name, appointment.time)


def run_demo() -> None:
    # Проверка 1: корректные записи и объект класса Appointment.
    appointments.clear()
    create_appointment("Иванова А.А.", 1, 1, "10:00")
    create_appointment("Петрова А.А.", 1, 1, "11:00")
    print_appointments()

    # Проверка 2: частично незаполненные поля не создают запись.
    appointments.clear()
    create_appointment("", 1, 1, "12:00")
    print(len(appointments))

    # Проверка 3: время вне рабочего диапазона не создаёт запись.
    appointments.clear()
    create_appointment("Сидорова А.А.", 1, 1, "00:00")
    print(len(appointments))


if __name__ == "__main__":
    run_demo()


