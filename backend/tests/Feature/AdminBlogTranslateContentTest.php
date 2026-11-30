<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AdminBlogTranslateContentTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_generate_blog_translation_via_mymemory(): void
    {
        Http::fake(function ($request) {
            $q = (string) ($request->data()['q'] ?? '');

            $map = [
                'Hello' => '标题',
                'Summary' => '摘要',
                'Meta title' => 'Meta',
                'Meta desc' => '描述',
                'travel, tips' => '关键词',
                'Body' => '正文',
            ];

            return Http::response([
                'responseStatus' => 200,
                'quotaFinished' => false,
                'responseData' => [
                    'translatedText' => $map[$q] ?? $q,
                ],
            ]);
        });

        $admin = User::factory()->create([
            'role' => 'admin',
            'is_owner' => true,
        ]);

        $response = $this->actingAs($admin)->postJson('/api/admin/blog/posts/translate-content', [
            'target_locale' => 'zh',
            'source' => [
                'title' => 'Hello',
                'excerpt' => 'Summary',
                'content' => '<p>Body</p>',
                'meta_title' => 'Meta title',
                'meta_description' => 'Meta desc',
                'meta_keywords' => 'travel, tips',
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('translation.title', '标题')
            ->assertJsonPath('translation.content', '<p>正文</p>');
    }

    public function test_translate_content_returns_meaningful_quota_error(): void
    {
        Http::fake([
            'https://api.mymemory.translated.net/get*' => Http::response([
                'responseStatus' => 200,
                'quotaFinished' => true,
                'responseData' => ['translatedText' => ''],
            ]),
        ]);

        $admin = User::factory()->create([
            'role' => 'admin',
            'is_owner' => true,
        ]);

        $response = $this->actingAs($admin)->postJson('/api/admin/blog/posts/translate-content', [
            'target_locale' => 'zh',
            'source' => [
                'title' => 'Hello',
                'excerpt' => '',
                'content' => '',
                'meta_title' => '',
                'meta_description' => '',
                'meta_keywords' => '',
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('code', 'translation_quota_exceeded')
            ->assertJsonStructure(['message']);
    }
}
