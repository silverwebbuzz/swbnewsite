<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Phase 4 (content import):
 * - categories and tags get a scope, so case studies can have their own archives
 *   (/categories/shopify/, /tag-casestudy/fashion/) next to the blog's;
 * - case studies get their taxonomy links and a list of project facts;
 * - media get a content hash (de-duplication) and the widths of their resized WebP copies.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->string('scope', 20)->default('post')->after('id')->index();
            $table->dropUnique(['slug']);
            $table->unique(['scope', 'slug']);
        });

        Schema::table('tags', function (Blueprint $table) {
            $table->string('scope', 20)->default('post')->after('id')->index();
            $table->dropUnique(['slug']);
            $table->unique(['scope', 'slug']);
            $table->text('description')->nullable()->after('path');
            $table->json('seo')->nullable()->after('description');
        });

        Schema::create('case_study_category', function (Blueprint $table) {
            $table->foreignId('case_study_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->primary(['case_study_id', 'category_id']);
        });

        Schema::create('case_study_tag', function (Blueprint $table) {
            $table->foreignId('case_study_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->primary(['case_study_id', 'tag_id']);
        });

        Schema::table('case_studies', function (Blueprint $table) {
            $table->json('facts')->nullable()->after('website_url');
        });

        Schema::table('media', function (Blueprint $table) {
            $table->char('sha256', 64)->nullable()->after('size')->index();
            $table->json('variants')->nullable()->after('height');
        });
    }

    public function down(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->dropIndex(['sha256']);
            $table->dropColumn(['sha256', 'variants']);
        });

        Schema::table('case_studies', function (Blueprint $table) {
            $table->dropColumn('facts');
        });

        Schema::dropIfExists('case_study_tag');
        Schema::dropIfExists('case_study_category');

        Schema::table('tags', function (Blueprint $table) {
            $table->dropUnique(['scope', 'slug']);
            $table->unique('slug');
            $table->dropIndex(['scope']);
            $table->dropColumn(['scope', 'description', 'seo']);
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropUnique(['scope', 'slug']);
            $table->unique('slug');
            $table->dropIndex(['scope']);
            $table->dropColumn('scope');
        });
    }
};
