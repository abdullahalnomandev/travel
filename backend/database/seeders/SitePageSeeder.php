<?php

namespace Database\Seeders;

use App\Models\SitePage;
use Illuminate\Database\Seeder;

class SitePageSeeder extends Seeder
{
    public function run(): void
    {
        $pages = [
            [
                'slug' => SitePage::SLUG_ABOUT,
                'title' => 'About us',
                'body' => '<p>Welcome to Nordova Travels. We connect travelers with curated tours and experiences.</p><p>Edit this page from the admin panel under <strong>Site pages</strong>.</p>',
                'meta_title' => 'About us',
                'meta_description' => 'Learn about Nordova Travels.',
                'is_published' => true,
            ],
            [
                'slug' => SitePage::SLUG_TERMS,
                'title' => 'Terms & Conditions',
                'body' => '<p>These terms govern your use of our website and bookings. Replace this placeholder with your legal terms.</p>',
                'meta_title' => 'Terms & Conditions',
                'meta_description' => 'Terms and conditions for using Nordova Travels.',
                'is_published' => true,
            ],
            [
                'slug' => SitePage::SLUG_PRIVACY,
                'title' => 'Privacy Policy',
                'body' => '<p>We respect your privacy. This policy explains what data we collect and how we use it.</p>',
                'meta_title' => 'Privacy Policy',
                'meta_description' => 'How Nordova Travels handles your personal data.',
                'is_published' => true,
            ],
            [
                'slug' => SitePage::SLUG_COOKIES,
                'title' => 'Cookie Policy',
                'body' => '<p>This page describes how we use cookies and similar technologies on our site.</p>',
                'meta_title' => 'Cookie Policy',
                'meta_description' => 'Cookie policy for Nordova Travels.',
                'is_published' => true,
            ],
        ];

        foreach ($pages as $page) {
            SitePage::query()->updateOrCreate(
                ['slug' => $page['slug']],
                $page,
            );
        }
    }
}
