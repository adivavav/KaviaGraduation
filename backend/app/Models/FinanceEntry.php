<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinanceEntry extends Model
{
    protected $fillable = [
        'entry_date',
        'type',
        'category',
        'title',
        'amount',
        'payment_method',
        'notes',
    ];

    protected $casts = [
        'entry_date' => 'date',
        'amount' => 'integer',
    ];
}
