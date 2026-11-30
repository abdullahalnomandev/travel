<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PartnershipInquiry extends Model
{
    public const STATUS_OPEN = 'open';

    public const STATUS_RESOLVED = 'resolved';

    protected $fillable = [
        'name',
        'operation_country',
        'portfolio_link',
        'phone',
        'email',
        'message',
        'status',
    ];
}
