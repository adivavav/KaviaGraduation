"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { API_BASE_URL } from "@/lib/catalog";
import { usePreferences } from "@/lib/preferences";

interface SlotDefinition {
  code: string;
  label: string;
}

interface AvailabilityResponse {
  month: string;
  today: string;
  slots: SlotDefinition[];
  booked_by_date: Record<string, string[]>;
  full_dates: string[];
}

interface AvailabilityPickerProps {
  selectedDate: string;
  selectedSlot: string;
  refreshKey: number;
  onSelectDate: (date: string) => void;
  onSelectSlot: (slot: string) => void;
  dateError?: string;
  slotError?: string;
}

const DEFAULT_SLOTS: SlotDefinition[] = [
  { code: "pagi", label: "Pagi (07:00 - 10:00)" },
  { code: "siang", label: "Siang (11:00 - 14:00)" },
  { code: "sore", label: "Sore (15:00 - 18:00)" },
];

const MONTH_NAMES_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const MONTH_NAMES_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_HEADERS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAY_HEADERS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatMonthParam(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

function formatDateIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function AvailabilityPicker({
  selectedDate,
  selectedSlot,
  refreshKey,
  onSelectDate,
  onSelectSlot,
  dateError,
  slotError,
}: AvailabilityPickerProps) {
  const { lang, theme } = usePreferences();
  const isEn = lang === "en";
  const isDark = theme === "dark";
  const monthNames = isEn ? MONTH_NAMES_EN : MONTH_NAMES_ID;
  const dayHeaders = isEn ? DAY_HEADERS_EN : DAY_HEADERS_ID;

  const now = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState<number>(now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(now.getMonth());
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [slots, setSlots] = useState<SlotDefinition[]>(DEFAULT_SLOTS);
  const [bookedByDate, setBookedByDate] = useState<Record<string, string[]>>({});
  const [fullDates, setFullDates] = useState<string[]>([]);
  const [todayIso, setTodayIso] = useState<string>(() =>
    formatDateIso(now.getFullYear(), now.getMonth(), now.getDate())
  );

  const monthParam = formatMonthParam(viewYear, viewMonth);

  const fetchAvailability = useCallback(async () => {
    setStatus("loading");
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `${API_BASE_URL}/api/v1/availability?month=${encodeURIComponent(monthParam)}`,
        {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data: AvailabilityResponse = await res.json();
      setSlots(data.slots?.length ? data.slots : DEFAULT_SLOTS);
      setBookedByDate(data.booked_by_date || {});
      setFullDates(data.full_dates || []);
      if (data.today) {
        setTodayIso(data.today);
      }
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [monthParam]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability, refreshKey]);

  const canGoPrev =
    viewYear > now.getFullYear() ||
    (viewYear === now.getFullYear() && viewMonth > now.getMonth());

  const maxDate = useMemo(() => {
    const d = new Date(now);
    d.setFullYear(d.getFullYear() + 1);
    return d;
  }, [now]);

  const canGoNext =
    viewYear < maxDate.getFullYear() ||
    (viewYear === maxDate.getFullYear() && viewMonth < maxDate.getMonth());

  const goPrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const leadingBlanks = Array.from({ length: firstDayOfWeek }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const bookedSlotsForSelected = selectedDate
    ? bookedByDate[selectedDate] || []
    : [];

  const handleDateClick = (iso: string) => {
    onSelectDate(iso);
    const taken = bookedByDate[iso] || [];
    // If currently selected slot is already booked on the newly picked date, switch to first available slot
    if (!selectedSlot || taken.includes(selectedSlot)) {
      const firstOpen = slots.find((s) => !taken.includes(s.code));
      onSelectSlot(firstOpen ? firstOpen.code : "");
    }
  };

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 ${
        isDark
          ? "border-[#38496e] bg-[#1b253c] text-[#f6f1e7]"
          : "border-[#e8dcc8] bg-[#faf7f2] text-[#1f2a44]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-[0.12em] ${
              isDark ? "text-[#c6a75e]" : "text-[#8f7435]"
            }`}
          >
            {isEn ? "Step 2: Tap Date & Session Time *" : "Langkah 2: Ketuk Tanggal & Jam Foto *"}
          </p>
          <p
            className={`mt-0.5 text-xs ${
              isDark ? "text-[#c8d1e0]" : "text-[#4e5b73]"
            }`}
          >
            {isEn
              ? "Tap an available date below, then choose Morning, Midday, or Afternoon."
              : "Ketuk angka tanggal yang tersedia, lalu pilih jam Pagi, Siang, atau Sore."}
          </p>
        </div>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <button
            type="button"
            onClick={goPrevMonth}
            disabled={!canGoPrev}
            aria-label={isEn ? "Previous month" : "Bulan sebelumnya"}
            className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors disabled:opacity-40 sm:min-h-[44px] sm:px-3 ${
              isDark
                ? "border-[#38496e] bg-[#273554] text-[#f6f1e7] hover:border-[#c6a75e]"
                : "border-[#e8dcc8] bg-white text-[#1f2a44] hover:border-[#c6a75e]"
            }`}
          >
            &larr; {isEn ? "Prev" : "Lalu"}
          </button>
          <span className="min-w-[110px] text-center text-xs font-semibold sm:min-w-[130px] sm:text-sm">
            {monthNames[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            disabled={!canGoNext}
            aria-label={isEn ? "Next month" : "Bulan berikutnya"}
            className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors disabled:opacity-40 sm:min-h-[44px] sm:px-3 ${
              isDark
                ? "border-[#38496e] bg-[#273554] text-[#f6f1e7] hover:border-[#c6a75e]"
                : "border-[#e8dcc8] bg-white text-[#1f2a44] hover:border-[#c6a75e]"
            }`}
          >
            {isEn ? "Next" : "Lanjut"} &rarr;
          </button>
        </div>
      </div>

      {/* Simple visual legend for everyday users */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px]">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`h-3 w-3 rounded border ${
              isDark ? "border-[#38496e] bg-[#273554]" : "border-[#dfd2bc] bg-white"
            }`}
          />
          <span>{isEn ? "Available" : "Tersedia"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`h-3 w-3 rounded border ${
              isDark
                ? "border-[#c6a75e] bg-[#c6a75e]"
                : "border-[#1f2a44] bg-[#1f2a44]"
            }`}
          />
          <span>{isEn ? "Selected" : "Dipilih"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`h-3 w-3 rounded border ${
              isDark ? "border-[#6e454b] bg-[#3a2632]" : "border-[#fca5a5] bg-[#fee2e2]"
            }`}
          />
          <span>{isEn ? "Full" : "Penuh"}</span>
        </span>
      </div>

      {status === "loading" && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 grid grid-cols-7 gap-1.5"
        >
          <span className="sr-only">
            {isEn ? "Checking live schedule..." : "Memeriksa jadwal tersedia..."}
          </span>
          {Array.from({ length: 14 }, (_, i) => (
            <div
              key={i}
              className={`h-11 animate-pulse rounded-lg ${
                isDark ? "bg-[#2a251f]" : "bg-[#e7dfd4]"
              }`}
            />
          ))}
        </div>
      )}

      {status === "error" && (
        <div
          role="alert"
          className={`mt-4 rounded-xl border p-4 text-xs ${
            isDark
              ? "border-[#e07a5f] bg-[#2a1a16] text-[#ffd6c9]"
              : "border-[#dc2626] bg-[#fee2e2] text-[#7f1d1d]"
          }`}
        >
          <p className="font-semibold">
            {isEn
              ? "Failed to load date availability."
              : "Gagal memuat jadwal tanggal."}
          </p>
          <button
            type="button"
            onClick={fetchAvailability}
            className="mt-3 min-h-[44px] rounded-xl bg-[#d4ae82] px-4 text-xs font-semibold text-[#11100e]"
          >
            {isEn ? "Reload Schedule" : "Muat Ulang Jadwal"}
          </button>
        </div>
      )}

      {status === "ready" && (
        <>
          <div
            className={`mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider ${
              isDark ? "text-[#b9b2a8]" : "text-[#524c44]"
            }`}
          >
            {dayHeaders.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div
            role="grid"
            aria-label={`${isEn ? "Availability calendar" : "Kalender ketersediaan"} ${monthNames[viewMonth]} ${viewYear}`}
            className="mt-1 grid grid-cols-7 gap-1.5"
          >
            {leadingBlanks.map((blank) => (
              <div key={`blank-${blank}`} aria-hidden="true" />
            ))}

            {days.map((day) => {
              const iso = formatDateIso(viewYear, viewMonth, day);
              const isPast = iso < todayIso;
              const takenSlots = bookedByDate[iso] || [];
              const remaining = Math.max(0, slots.length - takenSlots.length);
              const isFull = fullDates.includes(iso) || remaining === 0;
              const isSelected = selectedDate === iso;
              const isDisabled = isPast || isFull;

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleDateClick(iso)}
                  aria-pressed={isSelected}
                  aria-label={`${day} ${monthNames[viewMonth]} ${viewYear}, ${
                    isPast
                      ? isEn ? "past date" : "tanggal sudah lewat"
                      : isFull
                        ? isEn ? "full" : "penuh"
                        : `${remaining} ${isEn ? "slots available" : "slot tersedia"}`
                  }`}
                  className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl border px-1 py-1 text-xs transition-colors ${
                    isSelected
                      ? isDark
                        ? "border-[#c6a75e] bg-[#c6a75e] font-bold text-[#1f2a44]"
                        : "border-[#1f2a44] bg-[#1f2a44] font-bold text-[#faf7f2]"
                      : isPast
                        ? isDark
                          ? "border-transparent bg-[#172035] text-[#5e6e8f]"
                          : "border-transparent bg-[#f0e9dd] text-[#9aa3b4]"
                        : isFull
                          ? isDark
                            ? "border-[#6e454b] bg-[#3a2632] text-[#f2b5bc]"
                            : "border-[#fca5a5] bg-[#fee2e2] text-[#991b1b]"
                          : isDark
                            ? "border-[#38496e] bg-[#273554] text-[#f6f1e7] hover:border-[#c6a75e]"
                            : "border-[#e8dcc8] bg-white text-[#1f2a44] hover:border-[#c6a75e]"
                  }`}
                >
                  <span className="text-xs font-semibold sm:text-sm">{day}</span>
                  {!isPast && (
                    <span
                      className={`whitespace-nowrap text-[9px] leading-none sm:text-[11px] sm:leading-tight ${
                        isSelected
                          ? isDark ? "text-[#1f2a44]" : "text-[#e8dcc8]"
                          : isFull
                            ? isDark ? "text-[#f2b5bc]" : "text-[#991b1b]"
                            : remaining < slots.length
                              ? isDark
                                ? "text-[#c6a75e] font-semibold"
                                : "text-[#8f7435] font-semibold"
                              : isDark
                                ? "text-[#c8d1e0]"
                                : "text-[#4e5b73]"
                      }`}
                    >
                      {isFull ? (isEn ? "Full" : "Penuh") : `${remaining} slot`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {dateError && (
        <p
          className={`mt-2 text-xs font-medium ${
            isDark ? "text-[#f5b7a5]" : "text-[#b91c1c]"
          }`}
        >
          {isEn ? "Needs attention:" : "Perlu diperbaiki:"} {dateError}
        </p>
      )}

      {/* Time-Slot Selector for Selected Date */}
      <div
        className={`mt-5 border-t pt-4 ${
          isDark ? "border-[#2a2621]" : "border-[#e4ddd3]"
        }`}
      >
        <p
          className={`text-xs font-semibold uppercase tracking-[0.12em] ${
            isDark ? "text-[#d4ae82]" : "text-[#7a5329]"
          }`}
        >
          {isEn ? "Choose Session Time *" : "Pilih Jam Sesi *"}
        </p>

        {!selectedDate ? (
          <p
            className={`mt-2 text-xs ${
              isDark ? "text-[#b9b2a8]" : "text-[#524c44]"
            }`}
          >
            {isEn
              ? "Click a date on the calendar above to choose Morning, Midday, or Afternoon."
              : "Klik salah satu tanggal di kalender atas untuk memilih jam Pagi, Siang, atau Sore."}
          </p>
        ) : (
          <div
            role="radiogroup"
            aria-label={`${isEn ? "Available time slots for" : "Slot waktu tersedia untuk"} ${selectedDate}`}
            className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {slots.map((slot) => {
              const isBooked = bookedSlotsForSelected.includes(slot.code);
              const isChecked = selectedSlot === slot.code && !isBooked;
              const displayLabel = isEn
                ? slot.code === "pagi"
                  ? "Morning (07:00 - 10:00)"
                  : slot.code === "siang"
                    ? "Midday (11:00 - 14:00)"
                    : "Afternoon (15:00 - 18:00)"
                : slot.label;
              return (
                <button
                  key={slot.code}
                  type="button"
                  role="radio"
                  aria-checked={isChecked}
                  disabled={isBooked}
                  onClick={() => onSelectSlot(slot.code)}
                  className={`flex min-h-[50px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors ${
                    isChecked
                      ? isDark
                        ? "border-[#c6a75e] bg-[#c6a75e] text-[#1f2a44]"
                        : "border-[#1f2a44] bg-[#1f2a44] text-[#faf7f2]"
                      : isBooked
                        ? isDark
                          ? "border-[#6e454b] bg-[#3a2632] text-[#f2b5bc]"
                          : "border-[#fca5a5] bg-[#fee2e2] text-[#991b1b]"
                        : isDark
                          ? "border-[#38496e] bg-[#273554] text-[#f6f1e7] hover:border-[#c6a75e]"
                          : "border-[#e8dcc8] bg-white text-[#1f2a44] hover:border-[#c6a75e]"
                  }`}
                >
                  <span className="text-sm font-semibold">{displayLabel}</span>
                  <span
                    className={`mt-0.5 text-xs ${
                      isChecked
                        ? isDark ? "text-[#1f2a44]" : "text-[#e8dcc8]"
                        : isBooked
                          ? isDark ? "text-[#f2b5bc]" : "text-[#991b1b]"
                          : isDark ? "text-[#c8d1e0]" : "text-[#4e5b73]"
                    }`}
                  >
                    {isBooked
                      ? isEn ? "Booked" : "Sudah Terisi"
                      : isEn ? "Available" : "Tersedia"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {slotError && (
          <p
            className={`mt-2 text-xs font-medium ${
              isDark ? "text-[#f5b7a5]" : "text-[#b91c1c]"
            }`}
          >
            {isEn ? "Needs attention:" : "Perlu diperbaiki:"} {slotError}
          </p>
        )}
      </div>
    </div>
  );
}
