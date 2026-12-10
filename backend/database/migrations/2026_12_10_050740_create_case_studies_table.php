<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('case_studies', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('path')->unique();
            $table->string('status', 20)->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->text('excerpt')->nullable();
            $table->json('blocks')->nullable();
            $table->json('seo')->nullable();
            $table->foreignId('featured_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('show_in_sitemap')->default(true);
            $table->json('legacy')->nullable();
            $table->string('client')->nullable();
            $table->string('industry')->nullable();
            $table->json('technologies')->nullable();
            $table->string('website_url')->nullable();
            $table->timestamps();
            $table->index(['status', 'published_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('case_studies');
    }
};
