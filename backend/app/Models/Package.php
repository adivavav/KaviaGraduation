<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Package extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'tier_code',
        'summary',
        'duration_label',
        'deliverables',
        'price_label',
        'base_price',
        'city_coverage',
        'is_highlighted',
        'sort_order',
    ];

    protected $casts = [
        'deliverables' => 'array',
        'base_price' => 'integer',
        'is_highlighted' => 'boolean',
        'sort_order' => 'integer',
    ];
}
