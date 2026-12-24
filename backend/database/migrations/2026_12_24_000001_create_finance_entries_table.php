<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('finance_entries', function (Blueprint $table): void {
            $table->id();
            $table->date('entry_date');
            $table->string('type', 20); // 'income' | 'expense'
            $table->string('category', 60);
            $table->string('title', 140);
            $table->unsignedBigInteger('amount');
            $table->string('payment_method', 40)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['entry_date', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('finance_entries');
    }
};
