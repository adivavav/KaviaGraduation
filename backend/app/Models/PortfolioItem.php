<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PortfolioItem extends Model
{
    protected $fillable = [
        'slug',
        'title',
        'category',
        'campus',
        'venue',
        'city',
        'image_path',
        'alt_text',
        'caption',
        'featured',
        'sort_order',
    ];

    protected $casts = [
        'featured' => 'boolean',
        'sort_order' => 'integer',
    ];
}
