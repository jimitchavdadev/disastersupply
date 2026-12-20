class OfflineReliefUpdate {
  final int dispatchId;
  final String proofOfDelivery;
  final bool synced;

  OfflineReliefUpdate({
    required this.dispatchId,
    required this.proofOfDelivery,
    this.synced = false,
  });

  Map<String, dynamic> toJson() => {
    'dispatchId': dispatchId,
    'proofOfDelivery': proofOfDelivery,
    'synced': synced,
  };
}
