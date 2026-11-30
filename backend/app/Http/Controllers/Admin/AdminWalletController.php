<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminWalletTransactionResource;
use App\Services\WalletService;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminWalletController extends Controller
{
    public function __construct(private readonly WalletService $walletService) {}

    public function overview(Request $request): JsonResponse
    {
        $owner = $this->walletService->platformOwner();

        abort_if(! $owner, 500, 'Platform owner account is not configured.');

        return response()->json([
            'data' => $this->walletService->overview($owner, 'admin'),
        ]);
    }

    public function transactions(Request $request): AnonymousResourceCollection
    {
        $owner = $this->walletService->platformOwner();

        abort_if(! $owner, 500, 'Platform owner account is not configured.');

        $transactions = $this->walletService->paginateTransactions(
            $owner,
            Pagination::perPage($request),
            'admin',
            $request,
        );

        return AdminWalletTransactionResource::collection($transactions);
    }
}
