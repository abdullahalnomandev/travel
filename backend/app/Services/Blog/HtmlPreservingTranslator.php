<?php

namespace App\Services\Blog;

use DOMDocument;
use DOMXPath;

class HtmlPreservingTranslator
{
    public function __construct(
        private readonly MyMemoryTranslateClient $translator,
    ) {}

    public function translateDocument(string $html, string $target, string $source = 'en'): string
    {
        $html = (string) $html;
        if (trim($html) === '') {
            return '';
        }

        if (strip_tags($html) === $html) {
            return $this->translator->translate($html, $target, $source);
        }

        $previous = libxml_use_internal_errors(true);
        $dom = new DOMDocument('1.0', 'UTF-8');
        $wrapper = '<?xml encoding="utf-8"?><div id="blog-translate-root">'.$html.'</div>';
        $dom->loadHTML($wrapper, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);

        $root = $dom->getElementById('blog-translate-root');
        if (! $root) {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);

            return $this->translator->translate($html, $target, $source);
        }

        $xpath = new DOMXPath($dom);
        /** @var \DOMText $textNode */
        foreach ($xpath->query('//text()') as $textNode) {
            $parent = $textNode->parentNode;
            if ($parent instanceof \DOMElement) {
                $tag = strtolower($parent->nodeName);
                if (in_array($tag, ['script', 'style', 'code', 'pre'], true)) {
                    continue;
                }
            }

            $original = $textNode->nodeValue ?? '';
            if (trim($original) === '') {
                continue;
            }

            $textNode->nodeValue = $this->translator->translate($original, $target, $source);
        }

        $output = '';
        foreach ($root->childNodes as $child) {
            $output .= $dom->saveHTML($child);
        }

        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        return $output;
    }
}
