<?php

namespace App\Http\Controllers;

use App\Models\AdminSetting;
use App\Support\AdminSettingsSupport;
use Illuminate\Http\JsonResponse;

class PublicSettingsController extends Controller
{
    public function show(): JsonResponse
    {
        $setting = AdminSetting::instance();
        $business = AdminSettingsSupport::sectionToApi(
            'business',
            AdminSettingsSupport::mergeSection($setting, 'business')
        );
        $general = AdminSettingsSupport::sectionToApi(
            'general',
            AdminSettingsSupport::mergeSection($setting, 'general')
        );
        $seo = AdminSettingsSupport::sectionToApi(
            'seo',
            AdminSettingsSupport::mergeSection($setting, 'seo')
        );
        $seoKeywords = array_values(array_filter(
            $seo['keywords'] ?? [],
            static fn ($keyword) => is_string($keyword) && trim($keyword) !== ''
        ));

        return response()->json([
            'data' => [
                'dummyPayment' => (bool) config('payment.dummy'),
                'siteName' => $general['siteName'] ?? '',
                'seo' => [
                    'metaTitle' => (string) ($seo['metaTitle'] ?? ''),
                    'metaDescription' => (string) ($seo['metaDescription'] ?? ''),
                    'keywords' => $seoKeywords,
                ],
                'contact' => [
                    'email' => $business['email'] ?? '',
                    'emailLabel' => $business['emailLabel'] ?? '',
                    'phone' => $business['phone'] ?? '',
                    'address' => $business['address'] ?? '',
                    'whatsapp' => $business['whatsapp'] ?? '',
                    'whatsappLabel' => $business['whatsappLabel'] ?? '',
                    'contactAsideTitle' => $business['contactAsideTitle'] ?? '',
                    'contactAsideHint' => $business['contactAsideHint'] ?? '',
                    'supportTitle' => $business['supportTitle'] ?? '',
                    'supportRegions' => $business['supportRegions'] ?? [],
                ],
                'social' => $business['social'] ?? [
                    'facebook' => '',
                    'instagram' => '',
                    'twitter' => '',
                    'youtube' => '',
                ],
                'apps' => [
                    'appStoreUrl' => $business['appStoreUrl'] ?? '',
                    'googlePlayUrl' => $business['googlePlayUrl'] ?? '',
                ],
            ],
        ]);
    }
}
