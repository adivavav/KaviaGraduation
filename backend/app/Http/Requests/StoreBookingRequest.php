<?php

namespace App\Http\Requests;

use App\Models\Booking;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $clean = static fn (?string $val): ?string => $val === null
            ? null
            : trim(preg_replace('/\s+/', ' ', strip_tags($val)) ?? '');

        $this->merge([
            'full_name' => $clean($this->input('full_name')),
            'email' => $this->input('email') ? strtolower(trim((string) $this->input('email'))) : null,
            'whatsapp' => $this->input('whatsapp') ? preg_replace('/[^0-9+]/', '', (string) $this->input('whatsapp')) : null,
            'city' => $clean($this->input('city')),
            'campus' => $clean($this->input('campus')),
            'session_type' => $clean($this->input('session_type')),
            'package_slug' => $clean($this->input('package_slug')),
            'time_slot' => $this->input('time_slot') ? strtolower(trim((string) $this->input('time_slot'))) : null,
            'notes' => $clean($this->input('notes')),
        ]);
    }

    public function rules(): array
    {
        return [
            'full_name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'string', 'email:rfc', 'max:160'],
            'whatsapp' => ['required', 'string', 'regex:/^(\+62|62|0)[0-9]{8,14}$/'],
            'city' => ['required', 'string', Rule::in(['Yogyakarta', 'Solo', 'Semarang'])],
            'campus' => ['required', 'string', 'min:2', 'max:120'],
            'session_type' => ['required', 'string', Rule::in([
                'Personal Packages',
                'Family Packages',
                'Couple Packages',
                'Group Session',
                'Pre/Post Graduation',
            ])],
            'package_slug' => ['nullable', 'string', 'max:100', 'exists:packages,slug'],
            'preferred_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today', 'before_or_equal:+1 year'],
            'time_slot' => ['required', 'string', Rule::in(array_keys(Booking::TIME_SLOTS))],
            'notes' => ['nullable', 'string', 'max:600'],
        ];
    }

    public function messages(): array
    {
        return [
            'full_name.required' => 'Nama lengkap wajib diisi.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'whatsapp.required' => 'Nomor WhatsApp wajib diisi.',
            'whatsapp.regex' => 'Gunakan nomor WhatsApp Indonesia yang valid (misal: 081234567890 atau +6281234567890).',
            'city.in' => 'Pilih kota layanan yang tersedia: Yogyakarta, Solo, atau Semarang.',
            'campus.required' => 'Nama kampus atau venue wajib diisi.',
            'session_type.in' => 'Pilih jenis sesi yang tersedia.',
            'preferred_date.date_format' => 'Format tanggal harus YYYY-MM-DD.',
            'preferred_date.after_or_equal' => 'Tanggal sesi tidak boleh di masa lalu.',
            'time_slot.required' => 'Pilih slot waktu sesi (Pagi, Siang, atau Sore).',
            'time_slot.in' => 'Slot waktu tidak valid. Pilih Pagi, Siang, atau Sore.',
        ];
    }
}
