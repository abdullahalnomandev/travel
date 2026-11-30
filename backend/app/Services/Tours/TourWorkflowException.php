<?php

namespace App\Services\Tours;

use RuntimeException;

class TourWorkflowException extends RuntimeException
{
    public function __construct(string $message, public readonly int $status = 422)
    {
        parent::__construct($message);
    }
}
