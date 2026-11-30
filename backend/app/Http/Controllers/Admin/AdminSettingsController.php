<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminSetting;
use App\Support\AdminSettingsSupport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminSettingsController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user?->canAccessAdmin()) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $setting = AdminSetting::instance();
        $payload = AdminSettingsSupport::toApi($setting);

        if (! $user->hasAdminPermission('settings')) {
            $missing = array_values(array_filter(
                $payload['missing_fields'],
                fn ($field) => $field['section'] === 'security'
            ));

            $payload = [
                'security' => $payload['security'],
                'missing_fields' => $missing,
                'is_complete' => count($missing) === 0,
            ];
        }

        return response()->json([
            'data' => $payload,
        ]);
    }

    public function update(Request $request, string $section): JsonResponse
    {
        $user = $request->user();

        if (! AdminSettingsSupport::canUpdateSection($user, $section)) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if (! in_array($section, AdminSettingsSupport::SECTIONS, true)) {
            return response()->json(['message' => 'Invalid settings section.'], 422);
        }

        $requestData = self::decodedRequestBody($request);

        if ($requestData === []) {
            return response()->json([
                'message' => 'Request body is empty. Send JSON (Content-Type: application/json).',
            ], 422);
        }

        $setting = AdminSetting::instance();
        $existing = AdminSettingsSupport::mergeSection($setting, $section);
        $payloadForValidation = AdminSettingsSupport::payloadForValidation(
            $section,
            $existing,
            $requestData
        );

        validator(
            $payloadForValidation,
            AdminSettingsSupport::sectionRules($section)
        )->validate();

        $sectionData = AdminSettingsSupport::sectionFromApi(
            $section,
            $payloadForValidation,
            $existing
        );

        $setting->forceFill([$section => $sectionData]);

        if (! $setting->save()) {
            return response()->json(['message' => 'Could not persist settings.'], 500);
        }

        $payload = AdminSettingsSupport::toApi($setting->fresh());

        return response()->json([
            'message' => 'Settings updated successfully.',
            'data' => $payload,
        ]);
    }

    /** @return array<string, mixed> */
    private static function decodedRequestBody(Request $request): array
    {
        if ($request->isJson()) {
            $json = $request->json()->all();
            if ($json !== []) {
                return $json;
            }
        }

        $all = $request->all();
        if ($all !== []) {
            return $all;
        }

        $raw = $request->getContent();
        if (! is_string($raw) || trim($raw) === '') {
            return [];
        }

        $decoded = json_decode($raw, true);

        return is_array($decoded) ? $decoded : [];
    }
}
