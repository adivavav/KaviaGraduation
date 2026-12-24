<?php

use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AvailabilityController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\CatalogController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/catalog', [CatalogController::class, 'index'])
        ->middleware('throttle:api-read');

    Route::get('/availability', [AvailabilityController::class, 'index'])
        ->middleware('throttle:api-read');

    Route::post('/bookings', [BookingController::class, 'store'])
        ->middleware('throttle:booking-submit');

    // Admin authentication & protected management API
    Route::prefix('admin')->group(function (): void {
        Route::post('/login', [AdminAuthController::class, 'login'])
            ->middleware('throttle:admin-login');
        Route::post('/forgot-password', [AdminAuthController::class, 'forgotPassword'])
            ->middleware('throttle:admin-password-reset');
        Route::post('/reset-password', [AdminAuthController::class, 'resetPassword'])
            ->middleware('throttle:admin-password-reset');

        Route::middleware(['admin.auth', 'throttle:admin-api'])->group(function (): void {
            Route::get('/me', [AdminAuthController::class, 'me']);
            Route::post('/logout', [AdminAuthController::class, 'logout']);
            Route::post('/change-password', [AdminAuthController::class, 'changePassword']);

            Route::get('/dashboard', [AdminDashboardController::class, 'dashboard']);
            Route::post('/bookings/offline', [AdminDashboardController::class, 'storeOfflineBooking']);
            Route::patch('/bookings/{booking}', [AdminDashboardController::class, 'updateBooking']);
            Route::patch('/bookings/{booking}/status', [AdminDashboardController::class, 'updateBookingStatus']);
            Route::patch('/bookings/{booking}/payment', [AdminDashboardController::class, 'updateBookingPayment']);
            Route::delete('/bookings/{booking}', [AdminDashboardController::class, 'deleteBooking']);

            Route::post('/packages', [AdminDashboardController::class, 'storePackage']);
            Route::patch('/packages/{package}', [AdminDashboardController::class, 'updatePackage']);
            Route::delete('/packages/{package}', [AdminDashboardController::class, 'deletePackage']);

            Route::post('/portfolio', [AdminDashboardController::class, 'storePortfolioItem']);
            Route::patch('/portfolio/{portfolioItem}', [AdminDashboardController::class, 'updatePortfolioItem']);
            Route::delete('/portfolio/{portfolioItem}', [AdminDashboardController::class, 'deletePortfolioItem']);

            Route::post('/finance-entries', [AdminDashboardController::class, 'storeFinanceEntry']);
            Route::patch('/finance-entries/{financeEntry}', [AdminDashboardController::class, 'updateFinanceEntry']);
            Route::delete('/finance-entries/{financeEntry}', [AdminDashboardController::class, 'deleteFinanceEntry']);
        });
    });
});
