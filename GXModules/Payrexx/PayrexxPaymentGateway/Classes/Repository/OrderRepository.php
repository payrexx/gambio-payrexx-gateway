<?php
/**
 * Class OrderRepository.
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
namespace Payrexx\PayrexxPaymentGateway\Classes\Repository;

use Exception;
use IdType;
use StaticGXCoreLoader;
use StringType;

/**
 * Class OrderRepository.
 *
 * @category PaymentModule
 * @package  PayrexxPaymentGateway
 * @author   Payrexx <integration@payrexx.com>
 * @license  MIT License
 * @link     https://www.payrexx.com
 */
class OrderRepository
{
    const GATEWAY_ID_KEY = 'payrexxGatewayId';

    /**
     * Store the Payrexx gateway id on the order
     *
     * @param int $orderId   order id
     * @param int $gatewayId gateway id
     *
     * @return void
     */
    public function setGatewayId(int $orderId, int $gatewayId): void
    {
        $order = StaticGXCoreLoader::getService('OrderRead')->getOrderById(new IdType($orderId));
        $order->setAddonValue(new StringType(self::GATEWAY_ID_KEY), new StringType((string)$gatewayId));
        StaticGXCoreLoader::getService('AddonValue')->storeAddonValues($order);
    }

    /**
     * Get the Payrexx gateway id of the order
     *
     * @param int $orderId order id
     *
     * @return int 0 if the order has none
     */
    public function getGatewayId(int $orderId): int
    {
        $order = StaticGXCoreLoader::getService('OrderRead')->getOrderById(new IdType($orderId));
        $addonValues = $order->getAddonValues();
        return $addonValues->keyExists(self::GATEWAY_ID_KEY)
            ? (int)$addonValues->getValue(self::GATEWAY_ID_KEY)
            : 0;
    }

    /**
     * Get transition status by order id
     *
     * @param int $id transaction id
     *
     * @return string
     */
    public function getTransitionStatusByOrderId(int $id)
    {
        try {
            $db = StaticGXCoreLoader::getDatabaseQueryBuilder();
            $languages = $db->select('languages_id')
                ->where('code', 'en')
                ->get('languages')
                ->result_array();
            $langId =  $languages[0]['languages_id'];

            $orderStatus = $db->select('orders_status.orders_status_name')
                ->join('orders_status', 'orders.orders_status = orders_status.orders_status_id')
                ->where('orders_status.language_id', $langId)
                ->where('orders.orders_id', $id)
                ->limit(1)
                ->get('orders')
                ->result_array();
            return $orderStatus[0]['orders_status_name'];
        } catch (Exception $e) {
            return '';
        }
    }
}
