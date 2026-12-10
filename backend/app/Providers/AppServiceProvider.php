<?php

namespace App\Providers;

use App\Enums\UserRole;
use App\Models\Author;
use App\Models\CaseStudy;
use App\Models\Category;
use App\Models\Form;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Post;
use App\Models\Question;
use App\Models\Setting;
use App\Models\Tag;
use App\Models\User;
use App\Observers\ContentObserver;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Strong passwords everywhere (admin users, password resets).
        Password::defaults(function (): Password {
            $rule = Password::min(12)->letters()->mixedCase()->numbers()->symbols();

            return $this->app->isProduction() ? $rule->uncompromised() : $rule;
        });

        $this->configureRateLimits();

        foreach ([Page::class, Post::class, CaseStudy::class, Question::class, Category::class, Tag::class, Author::class, Menu::class, Setting::class, Form::class] as $model) {
            $model::observe(ContentObserver::class);
        }

        // Super admins pass every permission check.
        Gate::before(fn (User $user): ?bool => $user->hasRole(UserRole::SuperAdmin->value) ? true : null);

        // Audit trail for sign-ins.
        Event::listen(function (Login $event): void {
            if ($event->user instanceof User) {
                $event->user->forceFill(['last_login_at' => now()])->saveQuietly();
                activity('auth')->causedBy($event->user)->withProperties(['ip' => request()->ip()])->log('login');
            }
        });

        Event::listen(function (Failed $event): void {
            activity('auth')->withProperties([
                'email' => $event->credentials['email'] ?? null,
                'ip' => request()->ip(),
            ])->log('login_failed');
        });
    }

    /**
     * Public endpoints: content reads come from the Next.js server; forms from browsers.
     */
    private function configureRateLimits(): void
    {
        RateLimiter::for('content', fn (Request $request): Limit => Limit::perMinute(1200)->by($request->ip()));

        RateLimiter::for('altcha', fn (Request $request): Limit => Limit::perMinute(30)->by($request->ip()));

        RateLimiter::for('forms', fn (Request $request): array => [
            Limit::perMinute(5)->by('forms-minute:'.$request->ip()),
            Limit::perDay(30)->by('forms-day:'.$request->ip()),
        ]);
    }
}
