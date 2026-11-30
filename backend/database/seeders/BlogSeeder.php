<?php

namespace Database\Seeders;

use App\Models\BlogPost;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BlogSeeder extends Seeder
{
    public function run(): void
    {
        $posts = [
            [
                'title' => '10 Hidden Gems in Southeast Asia You Need to Visit This Year',
                'slug' => 'hidden-gems-southeast-asia',
                'excerpt' => 'Beyond the well-trodden tourist trails lies a collection of breathtaking destinations that most travelers never discover.',
                'content' => '<p>Southeast Asia is full of incredible destinations waiting to be explored. From secluded beaches to mountain villages, this guide covers the best hidden gems for your next adventure.</p>',
                'cover_image' => 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?q=80&w=1200&auto=format&fit=crop',
                'category' => 'Adventure',
                'author_name' => 'Sarah Mitchell',
                'tags' => ['Southeast Asia', 'Backpacking', 'Hidden Gems'],
                'status' => 'published',
                'is_featured' => true,
                'read_time_minutes' => 8,
                'published_at' => now()->subDays(2),
            ],
            [
                'title' => 'A Complete Guide to Backpacking Through Europe on a Budget',
                'slug' => 'backpacking-europe-on-a-budget',
                'excerpt' => 'Everything you need to know about traveling across Europe without breaking the bank.',
                'content' => '<p>Backpacking Europe on a budget is absolutely possible with the right planning. Here are our top tips for transport, accommodation, and food.</p>',
                'cover_image' => 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?q=80&w=1200&auto=format&fit=crop',
                'category' => 'Travel Tips',
                'author_name' => 'James Cooper',
                'tags' => ['budget', 'backpacking', 'europe'],
                'status' => 'published',
                'is_featured' => false,
                'read_time_minutes' => 6,
                'published_at' => now()->subDays(5),
            ],
            [
                'title' => 'The Best Street Food Markets in Osaka You Cannot Miss',
                'slug' => 'best-street-food-markets-osaka',
                'excerpt' => "A local's guide to navigating the vibrant food scene of Japan's culinary capital.",
                'content' => '<p>Osaka is a paradise for food lovers. Explore Dotonbori, Kuromon Market, and more in this local guide.</p>',
                'cover_image' => 'https://images.unsplash.com/photo-1590559899731-a382839e5549?q=80&w=1200&auto=format&fit=crop',
                'category' => 'Food & Culture',
                'author_name' => 'Yuki Tanaka',
                'tags' => ['food', 'osaka', 'japan'],
                'status' => 'published',
                'is_featured' => false,
                'read_time_minutes' => 5,
                'published_at' => now()->subDays(8),
            ],
        ];

        foreach ($posts as $post) {
            BlogPost::query()->updateOrCreate(
                ['slug' => $post['slug']],
                $post
            );
        }
    }
}
