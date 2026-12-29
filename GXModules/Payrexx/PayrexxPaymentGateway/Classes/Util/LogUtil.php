<?php
/**
 * Class LogUtil.
 *
 * Payment gateway for Payrexx AG.
 *
 * PHP version 7,8
 *
 * @category  PaymentModule
 * @package   PayrexxPaymentGateway
 * @author    Payrexx <integration@payrexx.com>
 * @copyright Payrexx AG
 * @license   MIT License
 * @link      https://www.payrexx.com
 */
namespace Payrexx\PayrexxPaymentGateway\Classes\Util;

use Throwable;
use function Gambio\Core\Logging\logger;

/**
 * Class LogUtil.
 *
 * @category PaymentModule
 * @package  PayrexxPaymentGateway
 * @author   Payrexx <integration@payrexx.com>
 * @license  MIT License
 * @link     https://www.payrexx.com
 */
class LogUtil
{
    /**
     * Write a warning to the log "payrexx" of the shop. Never throws, so it cannot break the checkout.
     *
     * @param string    $message Message
     * @param Throwable $error   Error, its message is left out because it can contain customer data
     * @param array     $context Ids that help to find the order
     *
     * @return void
     */
    public static function warning(string $message, Throwable $error, array $context = []): void
    {
        $context += [
            'error' => get_class($error),
            'code' => $error->getCode(),
            'file' => basename($error->getFile()) . ':' . $error->getLine(),
        ];
        try {
            logger('payrexx')->warning($message, $context);
        } catch (Throwable $e) {
        }
    }
}
