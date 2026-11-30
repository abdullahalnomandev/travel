<?php

namespace App\Http\Controllers;

use App\Services\Bokun\BokunAvailabilityService;
use App\Support\TransferBookingFacetsSupport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TransferBookingFacetsController extends Controller
{
    public function show(Request $request, BokunAvailabilityService $availability): JsonResponse
    {
        $location = $request->string('location')->toString();
        $date = $request->string('date')->toString();
        $loc = $location !== '' ? $location : null;
        $day = $date !== '' ? $date : null;

        // Hero / filters: synced DB only (bokun_tour_available_dates + locations). No Bókun HTTP here.
        if ($request->boolean('live')) {
            return response()->json([
                'data' => TransferBookingFacetsSupport::facetsLive($loc, $day, $availability),
            ]);
        }

        return response()->json([
            'data' => TransferBookingFacetsSupport::facets($loc, $day),
        ]);
    }
}
