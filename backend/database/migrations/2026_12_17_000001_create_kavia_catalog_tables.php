<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('portfolio_items', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('title', 160);
            $table->string('category', 40)->index();
            $table->string('campus', 120);
            $table->string('venue', 120);
            $table->string('city', 60)->index();
            $table->string('image_path', 255);
            $table->string('alt_text', 255);
            $table->text('caption')->nullable();
            $table->boolean('featured')->default(false)->index();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('packages', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 100)->unique();
            $table->string('name', 120);
            $table->string('tier_code', 40);
            $table->string('summary', 240);
            $table->string('duration_label', 80);
            $table->json('deliverables');
            $table->string('price_label', 120);
            $table->string('city_coverage', 120);
            $table->boolean('is_highlighted')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('reference_code', 24)->unique();
            $table->string('full_name', 120);
            $table->string('email', 160);
            $table->string('whatsapp', 30);
            $table->string('city', 40);
            $table->string('campus', 120);
            $table->string('session_type', 40);
            $table->string('package_slug', 100)->nullable();
            $table->date('preferred_date');
            $table->text('notes')->nullable();
            $table->string('status', 30)->default('pending')->index();
            $table->string('ip_hash', 64)->nullable();
            $table->timestamps();
        });

        Schema::create('newsletter_subscribers', function (Blueprint $table) {
            $table->id();
            $table->string('email', 160)->unique();
            $table->timestamp('subscribed_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('newsletter_subscribers');
        Schema::dropIfExists('bookings');
        Schema::dropIfExists('packages');
        Schema::dropIfExists('portfolio_items');
    }
};
