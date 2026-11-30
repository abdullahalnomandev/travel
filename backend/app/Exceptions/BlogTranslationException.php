<?php

namespace App\Exceptions;

use RuntimeException;

class BlogTranslationException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly string $errorCode = 'translation_failed',
    ) {
        parent::__construct($message);
    }
}
