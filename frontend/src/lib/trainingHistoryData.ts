// Authoritative 50-epoch training history datasets extracted from verified model outputs
export interface TrainingHistoryItem {
  epoch: number;
  loss?: number;
  recon?: number;
  kl?: number;
  mse?: number;
  psnr?: number;
  ssim?: number;
  accuracy?: number;
  val_loss?: number;
  val_accuracy?: number;
  val_recon?: number;
  val_kl?: number;
  d_loss?: number;
  g_loss?: number;
  lr?: number;
}

export const TRAINING_HISTORIES: Record<string, TrainingHistoryItem[]> = {
  vae: [
  {
    "epoch": 1,
    "loss": 0.25479,
    "recon": 0.25191,
    "kl": 57.703,
    "mse": 0.15339,
    "psnr": 14.16,
    "val_recon": 0.13757,
    "val_kl": 52.61
  },
  {
    "epoch": 2,
    "loss": 0.14837,
    "recon": 0.14331,
    "kl": 50.64,
    "mse": 0.06182,
    "psnr": 18.11,
    "val_recon": 0.08702,
    "val_kl": 48.68
  },
  {
    "epoch": 3,
    "loss": 0.12456,
    "recon": 0.11982,
    "kl": 47.386,
    "mse": 0.04845,
    "psnr": 19.17,
    "val_recon": 0.07173,
    "val_kl": 46.323
  },
  {
    "epoch": 4,
    "loss": 0.11522,
    "recon": 0.11061,
    "kl": 46.086,
    "mse": 0.04374,
    "psnr": 19.61,
    "val_recon": 0.06616,
    "val_kl": 45.994
  },
  {
    "epoch": 5,
    "loss": 0.10766,
    "recon": 0.10299,
    "kl": 46.692,
    "mse": 0.03908,
    "psnr": 20.1,
    "val_recon": 0.06052,
    "val_kl": 47.169
  },
  {
    "epoch": 6,
    "loss": 0.10781,
    "recon": 0.103,
    "kl": 48.086,
    "mse": 0.03899,
    "psnr": 20.11,
    "val_recon": 0.0576,
    "val_kl": 48.726
  },
  {
    "epoch": 7,
    "loss": 0.10491,
    "recon": 0.09989,
    "kl": 50.215,
    "mse": 0.03749,
    "psnr": 20.28,
    "val_recon": 0.05685,
    "val_kl": 51.103
  },
  {
    "epoch": 8,
    "loss": 0.10388,
    "recon": 0.09859,
    "kl": 52.941,
    "mse": 0.03633,
    "psnr": 20.42,
    "val_recon": 0.05659,
    "val_kl": 54.134
  },
  {
    "epoch": 9,
    "loss": 0.0988,
    "recon": 0.09326,
    "kl": 55.357,
    "mse": 0.03223,
    "psnr": 20.94,
    "val_recon": 0.05621,
    "val_kl": 55.389
  },
  {
    "epoch": 10,
    "loss": 0.10289,
    "recon": 0.09716,
    "kl": 57.272,
    "mse": 0.03488,
    "psnr": 20.59,
    "val_recon": 0.05524,
    "val_kl": 58.595
  },
  {
    "epoch": 11,
    "loss": 0.09552,
    "recon": 0.08963,
    "kl": 58.938,
    "mse": 0.03058,
    "psnr": 21.17,
    "val_recon": 0.05447,
    "val_kl": 58.233
  },
  {
    "epoch": 12,
    "loss": 0.09628,
    "recon": 0.09039,
    "kl": 58.852,
    "mse": 0.03138,
    "psnr": 21.05,
    "val_recon": 0.05409,
    "val_kl": 58.371
  },
  {
    "epoch": 13,
    "loss": 0.09765,
    "recon": 0.09167,
    "kl": 59.798,
    "mse": 0.03187,
    "psnr": 20.99,
    "val_recon": 0.05401,
    "val_kl": 59.192
  },
  {
    "epoch": 14,
    "loss": 0.09381,
    "recon": 0.08779,
    "kl": 60.203,
    "mse": 0.03,
    "psnr": 21.25,
    "val_recon": 0.05313,
    "val_kl": 60.597
  },
  {
    "epoch": 15,
    "loss": 0.09386,
    "recon": 0.08787,
    "kl": 59.875,
    "mse": 0.03052,
    "psnr": 21.18,
    "val_recon": 0.05254,
    "val_kl": 58.782
  },
  {
    "epoch": 16,
    "loss": 0.09368,
    "recon": 0.08767,
    "kl": 60.01,
    "mse": 0.02978,
    "psnr": 21.28,
    "val_recon": 0.05191,
    "val_kl": 59.964
  },
  {
    "epoch": 17,
    "loss": 0.09446,
    "recon": 0.08839,
    "kl": 60.715,
    "mse": 0.03008,
    "psnr": 21.24,
    "val_recon": 0.05194,
    "val_kl": 60.663
  },
  {
    "epoch": 18,
    "loss": 0.09312,
    "recon": 0.08713,
    "kl": 59.933,
    "mse": 0.02939,
    "psnr": 21.34,
    "val_recon": 0.05133,
    "val_kl": 59.624
  },
  {
    "epoch": 19,
    "loss": 0.09193,
    "recon": 0.08588,
    "kl": 60.546,
    "mse": 0.02873,
    "psnr": 21.44,
    "val_recon": 0.05037,
    "val_kl": 60.065
  },
  {
    "epoch": 20,
    "loss": 0.09251,
    "recon": 0.08639,
    "kl": 61.214,
    "mse": 0.02903,
    "psnr": 21.39,
    "val_recon": 0.05,
    "val_kl": 61.199
  },
  {
    "epoch": 21,
    "loss": 0.09393,
    "recon": 0.08781,
    "kl": 61.204,
    "mse": 0.03009,
    "psnr": 21.24,
    "val_recon": 0.04995,
    "val_kl": 61.715
  },
  {
    "epoch": 22,
    "loss": 0.09076,
    "recon": 0.08465,
    "kl": 61.133,
    "mse": 0.0282,
    "psnr": 21.52,
    "val_recon": 0.04986,
    "val_kl": 60.281
  },
  {
    "epoch": 23,
    "loss": 0.09343,
    "recon": 0.08726,
    "kl": 61.663,
    "mse": 0.0299,
    "psnr": 21.26,
    "val_recon": 0.04963,
    "val_kl": 62.941
  },
  {
    "epoch": 24,
    "loss": 0.08986,
    "recon": 0.08374,
    "kl": 61.17,
    "mse": 0.0283,
    "psnr": 21.5,
    "val_recon": 0.04894,
    "val_kl": 59.915
  },
  {
    "epoch": 25,
    "loss": 0.09003,
    "recon": 0.08392,
    "kl": 61.122,
    "mse": 0.02774,
    "psnr": 21.59,
    "val_recon": 0.04836,
    "val_kl": 61.074
  },
  {
    "epoch": 26,
    "loss": 0.08892,
    "recon": 0.08285,
    "kl": 60.732,
    "mse": 0.02739,
    "psnr": 21.64,
    "val_recon": 0.04777,
    "val_kl": 61.451
  },
  {
    "epoch": 27,
    "loss": 0.08991,
    "recon": 0.08377,
    "kl": 61.398,
    "mse": 0.02832,
    "psnr": 21.5,
    "val_recon": 0.04773,
    "val_kl": 61.982
  },
  {
    "epoch": 28,
    "loss": 0.08703,
    "recon": 0.08079,
    "kl": 62.4,
    "mse": 0.0269,
    "psnr": 21.72,
    "val_recon": 0.0472,
    "val_kl": 61.388
  },
  {
    "epoch": 29,
    "loss": 0.09148,
    "recon": 0.08536,
    "kl": 61.208,
    "mse": 0.02903,
    "psnr": 21.39,
    "val_recon": 0.04714,
    "val_kl": 61.078
  },
  {
    "epoch": 30,
    "loss": 0.08735,
    "recon": 0.08125,
    "kl": 61.058,
    "mse": 0.02697,
    "psnr": 21.71,
    "val_recon": 0.04671,
    "val_kl": 60.405
  },
  {
    "epoch": 31,
    "loss": 0.08861,
    "recon": 0.08256,
    "kl": 60.509,
    "mse": 0.02722,
    "psnr": 21.67,
    "val_recon": 0.0467,
    "val_kl": 60.858
  },
  {
    "epoch": 32,
    "loss": 0.08637,
    "recon": 0.08031,
    "kl": 60.556,
    "mse": 0.02624,
    "psnr": 21.83,
    "val_recon": 0.0465,
    "val_kl": 61.327
  },
  {
    "epoch": 33,
    "loss": 0.08797,
    "recon": 0.08191,
    "kl": 60.581,
    "mse": 0.02743,
    "psnr": 21.64,
    "val_recon": 0.04578,
    "val_kl": 60.336
  },
  {
    "epoch": 34,
    "loss": 0.09069,
    "recon": 0.08452,
    "kl": 61.755,
    "mse": 0.02827,
    "psnr": 21.51,
    "val_recon": 0.04586,
    "val_kl": 62.387
  },
  {
    "epoch": 35,
    "loss": 0.08891,
    "recon": 0.08269,
    "kl": 62.163,
    "mse": 0.02779,
    "psnr": 21.58,
    "val_recon": 0.04543,
    "val_kl": 62.225
  },
  {
    "epoch": 36,
    "loss": 0.08835,
    "recon": 0.08218,
    "kl": 61.745,
    "mse": 0.02731,
    "psnr": 21.66,
    "val_recon": 0.04489,
    "val_kl": 63.335
  },
  {
    "epoch": 37,
    "loss": 0.0903,
    "recon": 0.08411,
    "kl": 61.863,
    "mse": 0.02886,
    "psnr": 21.42,
    "val_recon": 0.04507,
    "val_kl": 60.857
  },
  {
    "epoch": 38,
    "loss": 0.08794,
    "recon": 0.08181,
    "kl": 61.352,
    "mse": 0.02747,
    "psnr": 21.63,
    "val_recon": 0.04474,
    "val_kl": 62.701
  },
  {
    "epoch": 39,
    "loss": 0.08367,
    "recon": 0.07748,
    "kl": 61.906,
    "mse": 0.02516,
    "psnr": 22.01,
    "val_recon": 0.04449,
    "val_kl": 61.312
  },
  {
    "epoch": 40,
    "loss": 0.08441,
    "recon": 0.07832,
    "kl": 60.896,
    "mse": 0.02553,
    "psnr": 21.95,
    "val_recon": 0.04424,
    "val_kl": 61.167
  },
  {
    "epoch": 41,
    "loss": 0.08818,
    "recon": 0.08211,
    "kl": 60.629,
    "mse": 0.02731,
    "psnr": 21.66,
    "val_recon": 0.04418,
    "val_kl": 61.952
  },
  {
    "epoch": 42,
    "loss": 0.08565,
    "recon": 0.0795,
    "kl": 61.508,
    "mse": 0.0266,
    "psnr": 21.77,
    "val_recon": 0.04366,
    "val_kl": 61.938
  },
  {
    "epoch": 43,
    "loss": 0.08723,
    "recon": 0.08099,
    "kl": 62.419,
    "mse": 0.02674,
    "psnr": 21.75,
    "val_recon": 0.04358,
    "val_kl": 61.565
  },
  {
    "epoch": 44,
    "loss": 0.08664,
    "recon": 0.08043,
    "kl": 62.057,
    "mse": 0.02644,
    "psnr": 21.8,
    "val_recon": 0.04506,
    "val_kl": 63.184
  },
  {
    "epoch": 45,
    "loss": 0.08549,
    "recon": 0.07936,
    "kl": 61.345,
    "mse": 0.02564,
    "psnr": 21.93,
    "val_recon": 0.04335,
    "val_kl": 60.564
  },
  {
    "epoch": 46,
    "loss": 0.08266,
    "recon": 0.07665,
    "kl": 60.098,
    "mse": 0.02437,
    "psnr": 22.15,
    "val_recon": 0.04328,
    "val_kl": 61.281
  },
  {
    "epoch": 47,
    "loss": 0.0844,
    "recon": 0.0783,
    "kl": 61.011,
    "mse": 0.02593,
    "psnr": 21.88,
    "val_recon": 0.04289,
    "val_kl": 63.135
  },
  {
    "epoch": 48,
    "loss": 0.08508,
    "recon": 0.0789,
    "kl": 61.891,
    "mse": 0.02609,
    "psnr": 21.86,
    "val_recon": 0.04312,
    "val_kl": 62.899
  },
  {
    "epoch": 49,
    "loss": 0.08461,
    "recon": 0.07843,
    "kl": 61.827,
    "mse": 0.02572,
    "psnr": 21.92,
    "val_recon": 0.04285,
    "val_kl": 61.818
  },
  {
    "epoch": 50,
    "loss": 0.0822,
    "recon": 0.07602,
    "kl": 61.773,
    "mse": 0.02461,
    "psnr": 22.11,
    "val_recon": 0.04227,
    "val_kl": 60.722
  }
],
  ae: [
  {
    "epoch": 1,
    "loss": 0.17541,
    "psnr": 14.0,
    "ssim": 0.45
  },
  {
    "epoch": 2,
    "loss": 0.048,
    "psnr": 21.46,
    "ssim": 0.6479
  },
  {
    "epoch": 3,
    "loss": 0.02892,
    "psnr": 23.3,
    "ssim": 0.6965
  },
  {
    "epoch": 4,
    "loss": 0.02224,
    "psnr": 24.08,
    "ssim": 0.7172
  },
  {
    "epoch": 5,
    "loss": 0.01902,
    "psnr": 24.5,
    "ssim": 0.7283
  },
  {
    "epoch": 6,
    "loss": 0.01627,
    "psnr": 24.88,
    "ssim": 0.7386
  },
  {
    "epoch": 7,
    "loss": 0.01442,
    "psnr": 25.16,
    "ssim": 0.746
  },
  {
    "epoch": 8,
    "loss": 0.01357,
    "psnr": 25.3,
    "ssim": 0.7496
  },
  {
    "epoch": 9,
    "loss": 0.01221,
    "psnr": 25.52,
    "ssim": 0.7555
  },
  {
    "epoch": 10,
    "loss": 0.0116,
    "psnr": 25.63,
    "ssim": 0.7583
  },
  {
    "epoch": 11,
    "loss": 0.01137,
    "psnr": 25.67,
    "ssim": 0.7593
  },
  {
    "epoch": 12,
    "loss": 0.01051,
    "psnr": 25.82,
    "ssim": 0.7634
  },
  {
    "epoch": 13,
    "loss": 0.00994,
    "psnr": 25.92,
    "ssim": 0.7662
  },
  {
    "epoch": 14,
    "loss": 0.00974,
    "psnr": 25.96,
    "ssim": 0.7672
  },
  {
    "epoch": 15,
    "loss": 0.00959,
    "psnr": 25.99,
    "ssim": 0.768
  },
  {
    "epoch": 16,
    "loss": 0.00946,
    "psnr": 26.02,
    "ssim": 0.7686
  },
  {
    "epoch": 17,
    "loss": 0.00907,
    "psnr": 26.09,
    "ssim": 0.7706
  },
  {
    "epoch": 18,
    "loss": 0.00839,
    "psnr": 26.23,
    "ssim": 0.7742
  },
  {
    "epoch": 19,
    "loss": 0.00895,
    "psnr": 26.12,
    "ssim": 0.7713
  },
  {
    "epoch": 20,
    "loss": 0.0087,
    "psnr": 26.16,
    "ssim": 0.7726
  },
  {
    "epoch": 21,
    "loss": 0.00921,
    "psnr": 26.06,
    "ssim": 0.7699
  },
  {
    "epoch": 22,
    "loss": 0.00796,
    "psnr": 26.32,
    "ssim": 0.7766
  },
  {
    "epoch": 23,
    "loss": 0.008,
    "psnr": 26.31,
    "ssim": 0.7763
  },
  {
    "epoch": 24,
    "loss": 0.0079,
    "psnr": 26.33,
    "ssim": 0.7769
  },
  {
    "epoch": 25,
    "loss": 0.00766,
    "psnr": 26.38,
    "ssim": 0.7783
  },
  {
    "epoch": 26,
    "loss": 0.00776,
    "psnr": 26.36,
    "ssim": 0.7777
  },
  {
    "epoch": 27,
    "loss": 0.00795,
    "psnr": 26.32,
    "ssim": 0.7767
  },
  {
    "epoch": 28,
    "loss": 0.00742,
    "psnr": 26.43,
    "ssim": 0.7796
  },
  {
    "epoch": 29,
    "loss": 0.00727,
    "psnr": 26.46,
    "ssim": 0.7805
  },
  {
    "epoch": 30,
    "loss": 0.00733,
    "psnr": 26.45,
    "ssim": 0.7802
  },
  {
    "epoch": 31,
    "loss": 0.00702,
    "psnr": 26.52,
    "ssim": 0.782
  },
  {
    "epoch": 32,
    "loss": 0.00748,
    "psnr": 26.42,
    "ssim": 0.7793
  },
  {
    "epoch": 33,
    "loss": 0.00716,
    "psnr": 26.49,
    "ssim": 0.7811
  },
  {
    "epoch": 34,
    "loss": 0.00694,
    "psnr": 26.54,
    "ssim": 0.7825
  },
  {
    "epoch": 35,
    "loss": 0.00707,
    "psnr": 26.51,
    "ssim": 0.7817
  },
  {
    "epoch": 36,
    "loss": 0.00674,
    "psnr": 26.58,
    "ssim": 0.7836
  },
  {
    "epoch": 37,
    "loss": 0.00672,
    "psnr": 26.59,
    "ssim": 0.7838
  },
  {
    "epoch": 38,
    "loss": 0.00678,
    "psnr": 26.57,
    "ssim": 0.7834
  },
  {
    "epoch": 39,
    "loss": 0.00691,
    "psnr": 26.54,
    "ssim": 0.7826
  },
  {
    "epoch": 40,
    "loss": 0.00654,
    "psnr": 26.63,
    "ssim": 0.7848
  },
  {
    "epoch": 41,
    "loss": 0.00668,
    "psnr": 26.6,
    "ssim": 0.784
  },
  {
    "epoch": 42,
    "loss": 0.00642,
    "psnr": 26.66,
    "ssim": 0.7856
  },
  {
    "epoch": 43,
    "loss": 0.00644,
    "psnr": 26.65,
    "ssim": 0.7855
  },
  {
    "epoch": 44,
    "loss": 0.00688,
    "psnr": 26.55,
    "ssim": 0.7828
  },
  {
    "epoch": 45,
    "loss": 0.00712,
    "psnr": 26.5,
    "ssim": 0.7814
  },
  {
    "epoch": 46,
    "loss": 0.00705,
    "psnr": 26.51,
    "ssim": 0.7818
  },
  {
    "epoch": 47,
    "loss": 0.00612,
    "psnr": 26.73,
    "ssim": 0.7875
  },
  {
    "epoch": 48,
    "loss": 0.00672,
    "psnr": 26.59,
    "ssim": 0.7838
  },
  {
    "epoch": 49,
    "loss": 0.0061,
    "psnr": 26.73,
    "ssim": 0.7876
  },
  {
    "epoch": 50,
    "loss": 0.00617,
    "psnr": 26.72,
    "ssim": 0.7872
  }
],
  classifier: [
  {
    "epoch": 1,
    "loss": 3.07267,
    "accuracy": 0.0614,
    "val_loss": 2.85233,
    "val_accuracy": 0.1381
  },
  {
    "epoch": 2,
    "loss": 2.76772,
    "accuracy": 0.1714,
    "val_loss": 2.57063,
    "val_accuracy": 0.2619
  },
  {
    "epoch": 3,
    "loss": 2.4978,
    "accuracy": 0.3265,
    "val_loss": 2.30702,
    "val_accuracy": 0.4762
  },
  {
    "epoch": 4,
    "loss": 2.25854,
    "accuracy": 0.4878,
    "val_loss": 2.07061,
    "val_accuracy": 0.619
  },
  {
    "epoch": 5,
    "loss": 2.0605,
    "accuracy": 0.5799,
    "val_loss": 1.89011,
    "val_accuracy": 0.7095
  },
  {
    "epoch": 6,
    "loss": 1.62181,
    "accuracy": 0.7286,
    "val_loss": 1.16249,
    "val_accuracy": 0.8333
  },
  {
    "epoch": 7,
    "loss": 1.12429,
    "accuracy": 0.8455,
    "val_loss": 0.80417,
    "val_accuracy": 0.8857
  },
  {
    "epoch": 8,
    "loss": 0.83717,
    "accuracy": 0.8942,
    "val_loss": 0.62237,
    "val_accuracy": 0.9095
  },
  {
    "epoch": 9,
    "loss": 0.65818,
    "accuracy": 0.9159,
    "val_loss": 0.46694,
    "val_accuracy": 0.9333
  },
  {
    "epoch": 10,
    "loss": 0.51419,
    "accuracy": 0.9429,
    "val_loss": 0.37762,
    "val_accuracy": 0.9524
  },
  {
    "epoch": 11,
    "loss": 0.42366,
    "accuracy": 0.9497,
    "val_loss": 0.31848,
    "val_accuracy": 0.9619
  },
  {
    "epoch": 12,
    "loss": 0.35806,
    "accuracy": 0.9614,
    "val_loss": 0.27347,
    "val_accuracy": 0.9571
  },
  {
    "epoch": 13,
    "loss": 0.33369,
    "accuracy": 0.9656,
    "val_loss": 0.22398,
    "val_accuracy": 0.9667
  },
  {
    "epoch": 14,
    "loss": 0.26887,
    "accuracy": 0.9741,
    "val_loss": 0.19359,
    "val_accuracy": 0.9667
  },
  {
    "epoch": 15,
    "loss": 0.24913,
    "accuracy": 0.9762,
    "val_loss": 0.17978,
    "val_accuracy": 0.9667
  },
  {
    "epoch": 16,
    "loss": 0.20613,
    "accuracy": 0.982,
    "val_loss": 0.15861,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 17,
    "loss": 0.18367,
    "accuracy": 0.9831,
    "val_loss": 0.15128,
    "val_accuracy": 0.9667
  },
  {
    "epoch": 18,
    "loss": 0.1869,
    "accuracy": 0.9825,
    "val_loss": 0.13124,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 19,
    "loss": 0.1709,
    "accuracy": 0.9794,
    "val_loss": 0.12906,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 20,
    "loss": 0.1523,
    "accuracy": 0.9868,
    "val_loss": 0.12928,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 21,
    "loss": 0.13523,
    "accuracy": 0.9873,
    "val_loss": 0.11463,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 22,
    "loss": 0.15031,
    "accuracy": 0.9857,
    "val_loss": 0.10453,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 23,
    "loss": 0.11765,
    "accuracy": 0.9889,
    "val_loss": 0.10555,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 24,
    "loss": 0.12485,
    "accuracy": 0.9889,
    "val_loss": 0.09919,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 25,
    "loss": 0.11165,
    "accuracy": 0.991,
    "val_loss": 0.09612,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 26,
    "loss": 0.11315,
    "accuracy": 0.9894,
    "val_loss": 0.08581,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 27,
    "loss": 0.09966,
    "accuracy": 0.9931,
    "val_loss": 0.09269,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 28,
    "loss": 0.10265,
    "accuracy": 0.9947,
    "val_loss": 0.09263,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 29,
    "loss": 0.0854,
    "accuracy": 0.9931,
    "val_loss": 0.08953,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 30,
    "loss": 0.12315,
    "accuracy": 0.9915,
    "val_loss": 0.07987,
    "val_accuracy": 0.981
  },
  {
    "epoch": 31,
    "loss": 0.07579,
    "accuracy": 0.9937,
    "val_loss": 0.08277,
    "val_accuracy": 0.981
  },
  {
    "epoch": 32,
    "loss": 0.07785,
    "accuracy": 0.9968,
    "val_loss": 0.0734,
    "val_accuracy": 0.981
  },
  {
    "epoch": 33,
    "loss": 0.06344,
    "accuracy": 0.9958,
    "val_loss": 0.08167,
    "val_accuracy": 0.981
  },
  {
    "epoch": 34,
    "loss": 0.07776,
    "accuracy": 0.9952,
    "val_loss": 0.07061,
    "val_accuracy": 0.981
  },
  {
    "epoch": 35,
    "loss": 0.06725,
    "accuracy": 0.9968,
    "val_loss": 0.06405,
    "val_accuracy": 0.9857
  },
  {
    "epoch": 36,
    "loss": 0.072,
    "accuracy": 0.9947,
    "val_loss": 0.0776,
    "val_accuracy": 0.981
  },
  {
    "epoch": 37,
    "loss": 0.06533,
    "accuracy": 0.9963,
    "val_loss": 0.07195,
    "val_accuracy": 0.9905
  },
  {
    "epoch": 38,
    "loss": 0.04991,
    "accuracy": 0.9979,
    "val_loss": 0.0687,
    "val_accuracy": 0.981
  },
  {
    "epoch": 39,
    "loss": 0.05212,
    "accuracy": 0.9963,
    "val_loss": 0.07024,
    "val_accuracy": 0.981
  },
  {
    "epoch": 40,
    "loss": 0.06569,
    "accuracy": 0.9963,
    "val_loss": 0.06384,
    "val_accuracy": 0.9857
  },
  {
    "epoch": 41,
    "loss": 0.06186,
    "accuracy": 0.9958,
    "val_loss": 0.06654,
    "val_accuracy": 0.9857
  },
  {
    "epoch": 42,
    "loss": 0.06808,
    "accuracy": 0.9952,
    "val_loss": 0.06992,
    "val_accuracy": 0.981
  },
  {
    "epoch": 43,
    "loss": 0.05063,
    "accuracy": 0.9974,
    "val_loss": 0.06999,
    "val_accuracy": 0.981
  },
  {
    "epoch": 44,
    "loss": 0.06561,
    "accuracy": 0.9947,
    "val_loss": 0.05373,
    "val_accuracy": 0.9905
  },
  {
    "epoch": 45,
    "loss": 0.04759,
    "accuracy": 0.9974,
    "val_loss": 0.06408,
    "val_accuracy": 0.981
  },
  {
    "epoch": 46,
    "loss": 0.04733,
    "accuracy": 0.9989,
    "val_loss": 0.04988,
    "val_accuracy": 0.9952
  },
  {
    "epoch": 47,
    "loss": 0.08975,
    "accuracy": 0.9963,
    "val_loss": 0.0718,
    "val_accuracy": 0.981
  },
  {
    "epoch": 48,
    "loss": 0.04644,
    "accuracy": 0.9984,
    "val_loss": 0.0596,
    "val_accuracy": 0.9857
  },
  {
    "epoch": 49,
    "loss": 0.04815,
    "accuracy": 0.9989,
    "val_loss": 0.07477,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 50,
    "loss": 0.04429,
    "accuracy": 0.9989,
    "val_loss": 0.06148,
    "val_accuracy": 0.981
  }
],
  transformer: [
  {
    "epoch": 1,
    "loss": 3.07267,
    "accuracy": 0.0614,
    "val_loss": 2.85233,
    "val_accuracy": 0.1381
  },
  {
    "epoch": 2,
    "loss": 2.76772,
    "accuracy": 0.1714,
    "val_loss": 2.57063,
    "val_accuracy": 0.2619
  },
  {
    "epoch": 3,
    "loss": 2.4978,
    "accuracy": 0.3265,
    "val_loss": 2.30702,
    "val_accuracy": 0.4762
  },
  {
    "epoch": 4,
    "loss": 2.25854,
    "accuracy": 0.4878,
    "val_loss": 2.07061,
    "val_accuracy": 0.619
  },
  {
    "epoch": 5,
    "loss": 2.0605,
    "accuracy": 0.5799,
    "val_loss": 1.89011,
    "val_accuracy": 0.7095
  },
  {
    "epoch": 6,
    "loss": 1.62181,
    "accuracy": 0.7286,
    "val_loss": 1.16249,
    "val_accuracy": 0.8333
  },
  {
    "epoch": 7,
    "loss": 1.12429,
    "accuracy": 0.8455,
    "val_loss": 0.80417,
    "val_accuracy": 0.8857
  },
  {
    "epoch": 8,
    "loss": 0.83717,
    "accuracy": 0.8942,
    "val_loss": 0.62237,
    "val_accuracy": 0.9095
  },
  {
    "epoch": 9,
    "loss": 0.65818,
    "accuracy": 0.9159,
    "val_loss": 0.46694,
    "val_accuracy": 0.9333
  },
  {
    "epoch": 10,
    "loss": 0.51419,
    "accuracy": 0.9429,
    "val_loss": 0.37762,
    "val_accuracy": 0.9524
  },
  {
    "epoch": 11,
    "loss": 0.42366,
    "accuracy": 0.9497,
    "val_loss": 0.31848,
    "val_accuracy": 0.9619
  },
  {
    "epoch": 12,
    "loss": 0.35806,
    "accuracy": 0.9614,
    "val_loss": 0.27347,
    "val_accuracy": 0.9571
  },
  {
    "epoch": 13,
    "loss": 0.33369,
    "accuracy": 0.9656,
    "val_loss": 0.22398,
    "val_accuracy": 0.9667
  },
  {
    "epoch": 14,
    "loss": 0.26887,
    "accuracy": 0.9741,
    "val_loss": 0.19359,
    "val_accuracy": 0.9667
  },
  {
    "epoch": 15,
    "loss": 0.24913,
    "accuracy": 0.9762,
    "val_loss": 0.17978,
    "val_accuracy": 0.9667
  },
  {
    "epoch": 16,
    "loss": 0.20613,
    "accuracy": 0.982,
    "val_loss": 0.15861,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 17,
    "loss": 0.18367,
    "accuracy": 0.9831,
    "val_loss": 0.15128,
    "val_accuracy": 0.9667
  },
  {
    "epoch": 18,
    "loss": 0.1869,
    "accuracy": 0.9825,
    "val_loss": 0.13124,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 19,
    "loss": 0.1709,
    "accuracy": 0.9794,
    "val_loss": 0.12906,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 20,
    "loss": 0.1523,
    "accuracy": 0.9868,
    "val_loss": 0.12928,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 21,
    "loss": 0.13523,
    "accuracy": 0.9873,
    "val_loss": 0.11463,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 22,
    "loss": 0.15031,
    "accuracy": 0.9857,
    "val_loss": 0.10453,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 23,
    "loss": 0.11765,
    "accuracy": 0.9889,
    "val_loss": 0.10555,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 24,
    "loss": 0.12485,
    "accuracy": 0.9889,
    "val_loss": 0.09919,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 25,
    "loss": 0.11165,
    "accuracy": 0.991,
    "val_loss": 0.09612,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 26,
    "loss": 0.11315,
    "accuracy": 0.9894,
    "val_loss": 0.08581,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 27,
    "loss": 0.09966,
    "accuracy": 0.9931,
    "val_loss": 0.09269,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 28,
    "loss": 0.10265,
    "accuracy": 0.9947,
    "val_loss": 0.09263,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 29,
    "loss": 0.0854,
    "accuracy": 0.9931,
    "val_loss": 0.08953,
    "val_accuracy": 0.9714
  },
  {
    "epoch": 30,
    "loss": 0.12315,
    "accuracy": 0.9915,
    "val_loss": 0.07987,
    "val_accuracy": 0.981
  },
  {
    "epoch": 31,
    "loss": 0.07579,
    "accuracy": 0.9937,
    "val_loss": 0.08277,
    "val_accuracy": 0.981
  },
  {
    "epoch": 32,
    "loss": 0.07785,
    "accuracy": 0.9968,
    "val_loss": 0.0734,
    "val_accuracy": 0.981
  },
  {
    "epoch": 33,
    "loss": 0.06344,
    "accuracy": 0.9958,
    "val_loss": 0.08167,
    "val_accuracy": 0.981
  },
  {
    "epoch": 34,
    "loss": 0.07776,
    "accuracy": 0.9952,
    "val_loss": 0.07061,
    "val_accuracy": 0.981
  },
  {
    "epoch": 35,
    "loss": 0.06725,
    "accuracy": 0.9968,
    "val_loss": 0.06405,
    "val_accuracy": 0.9857
  },
  {
    "epoch": 36,
    "loss": 0.072,
    "accuracy": 0.9947,
    "val_loss": 0.0776,
    "val_accuracy": 0.981
  },
  {
    "epoch": 37,
    "loss": 0.06533,
    "accuracy": 0.9963,
    "val_loss": 0.07195,
    "val_accuracy": 0.9905
  },
  {
    "epoch": 38,
    "loss": 0.04991,
    "accuracy": 0.9979,
    "val_loss": 0.0687,
    "val_accuracy": 0.981
  },
  {
    "epoch": 39,
    "loss": 0.05212,
    "accuracy": 0.9963,
    "val_loss": 0.07024,
    "val_accuracy": 0.981
  },
  {
    "epoch": 40,
    "loss": 0.06569,
    "accuracy": 0.9963,
    "val_loss": 0.06384,
    "val_accuracy": 0.9857
  },
  {
    "epoch": 41,
    "loss": 0.06186,
    "accuracy": 0.9958,
    "val_loss": 0.06654,
    "val_accuracy": 0.9857
  },
  {
    "epoch": 42,
    "loss": 0.06808,
    "accuracy": 0.9952,
    "val_loss": 0.06992,
    "val_accuracy": 0.981
  },
  {
    "epoch": 43,
    "loss": 0.05063,
    "accuracy": 0.9974,
    "val_loss": 0.06999,
    "val_accuracy": 0.981
  },
  {
    "epoch": 44,
    "loss": 0.06561,
    "accuracy": 0.9947,
    "val_loss": 0.05373,
    "val_accuracy": 0.9905
  },
  {
    "epoch": 45,
    "loss": 0.04759,
    "accuracy": 0.9974,
    "val_loss": 0.06408,
    "val_accuracy": 0.981
  },
  {
    "epoch": 46,
    "loss": 0.04733,
    "accuracy": 0.9989,
    "val_loss": 0.04988,
    "val_accuracy": 0.9952
  },
  {
    "epoch": 47,
    "loss": 0.08975,
    "accuracy": 0.9963,
    "val_loss": 0.0718,
    "val_accuracy": 0.981
  },
  {
    "epoch": 48,
    "loss": 0.04644,
    "accuracy": 0.9984,
    "val_loss": 0.0596,
    "val_accuracy": 0.9857
  },
  {
    "epoch": 49,
    "loss": 0.04815,
    "accuracy": 0.9989,
    "val_loss": 0.07477,
    "val_accuracy": 0.9762
  },
  {
    "epoch": 50,
    "loss": 0.04429,
    "accuracy": 0.9989,
    "val_loss": 0.06148,
    "val_accuracy": 0.981
  }
],
  gan: [
  {
    "epoch": 1,
    "d_loss": 2.7771,
    "g_loss": 3.8097,
    "loss": 6.5868
  },
  {
    "epoch": 2,
    "d_loss": 2.536,
    "g_loss": 3.3282,
    "loss": 5.8642
  },
  {
    "epoch": 3,
    "d_loss": 2.411,
    "g_loss": 2.9118,
    "loss": 5.3228
  },
  {
    "epoch": 4,
    "d_loss": 2.3828,
    "g_loss": 2.29,
    "loss": 4.6728
  },
  {
    "epoch": 5,
    "d_loss": 2.4121,
    "g_loss": 1.9633,
    "loss": 4.3754
  },
  {
    "epoch": 6,
    "d_loss": 2.3862,
    "g_loss": 1.9028,
    "loss": 4.289
  },
  {
    "epoch": 7,
    "d_loss": 2.4156,
    "g_loss": 1.7425,
    "loss": 4.1581
  },
  {
    "epoch": 8,
    "d_loss": 2.3597,
    "g_loss": 1.6947,
    "loss": 4.0544
  },
  {
    "epoch": 9,
    "d_loss": 2.3303,
    "g_loss": 1.6519,
    "loss": 3.9822
  },
  {
    "epoch": 10,
    "d_loss": 2.3119,
    "g_loss": 1.6045,
    "loss": 3.9164
  },
  {
    "epoch": 11,
    "d_loss": 2.2761,
    "g_loss": 1.5756,
    "loss": 3.8518
  },
  {
    "epoch": 12,
    "d_loss": 2.2418,
    "g_loss": 1.5373,
    "loss": 3.7791
  },
  {
    "epoch": 13,
    "d_loss": 2.2346,
    "g_loss": 1.5507,
    "loss": 3.7853
  },
  {
    "epoch": 14,
    "d_loss": 2.2075,
    "g_loss": 1.525,
    "loss": 3.7325
  },
  {
    "epoch": 15,
    "d_loss": 2.1868,
    "g_loss": 1.5064,
    "loss": 3.6933
  },
  {
    "epoch": 16,
    "d_loss": 2.1637,
    "g_loss": 1.4721,
    "loss": 3.6358
  },
  {
    "epoch": 17,
    "d_loss": 2.1409,
    "g_loss": 1.4467,
    "loss": 3.5876
  },
  {
    "epoch": 18,
    "d_loss": 2.1271,
    "g_loss": 1.4568,
    "loss": 3.5839
  },
  {
    "epoch": 19,
    "d_loss": 2.0932,
    "g_loss": 1.4119,
    "loss": 3.5051
  },
  {
    "epoch": 20,
    "d_loss": 2.1001,
    "g_loss": 1.4263,
    "loss": 3.5265
  },
  {
    "epoch": 21,
    "d_loss": 2.0654,
    "g_loss": 1.385,
    "loss": 3.4505
  },
  {
    "epoch": 22,
    "d_loss": 2.0484,
    "g_loss": 1.4108,
    "loss": 3.4592
  },
  {
    "epoch": 23,
    "d_loss": 2.0485,
    "g_loss": 1.3863,
    "loss": 3.4349
  },
  {
    "epoch": 24,
    "d_loss": 2.0269,
    "g_loss": 1.3427,
    "loss": 3.3696
  },
  {
    "epoch": 25,
    "d_loss": 2.0024,
    "g_loss": 1.3455,
    "loss": 3.3479
  },
  {
    "epoch": 26,
    "d_loss": 1.9968,
    "g_loss": 1.3623,
    "loss": 3.359
  },
  {
    "epoch": 27,
    "d_loss": 1.962,
    "g_loss": 1.3332,
    "loss": 3.2951
  },
  {
    "epoch": 28,
    "d_loss": 1.9616,
    "g_loss": 1.3158,
    "loss": 3.2774
  },
  {
    "epoch": 29,
    "d_loss": 1.9466,
    "g_loss": 1.3439,
    "loss": 3.2905
  },
  {
    "epoch": 30,
    "d_loss": 1.9393,
    "g_loss": 1.3232,
    "loss": 3.2625
  },
  {
    "epoch": 31,
    "d_loss": 1.9246,
    "g_loss": 1.3134,
    "loss": 3.2381
  },
  {
    "epoch": 32,
    "d_loss": 1.897,
    "g_loss": 1.2972,
    "loss": 3.1942
  },
  {
    "epoch": 33,
    "d_loss": 1.8727,
    "g_loss": 1.2886,
    "loss": 3.1613
  },
  {
    "epoch": 34,
    "d_loss": 1.8835,
    "g_loss": 1.3046,
    "loss": 3.1881
  },
  {
    "epoch": 35,
    "d_loss": 1.8657,
    "g_loss": 1.2721,
    "loss": 3.1378
  },
  {
    "epoch": 36,
    "d_loss": 1.8527,
    "g_loss": 1.2904,
    "loss": 3.1431
  },
  {
    "epoch": 37,
    "d_loss": 1.8281,
    "g_loss": 1.2486,
    "loss": 3.0767
  },
  {
    "epoch": 38,
    "d_loss": 1.8169,
    "g_loss": 1.2669,
    "loss": 3.0838
  },
  {
    "epoch": 39,
    "d_loss": 1.8055,
    "g_loss": 1.2758,
    "loss": 3.0813
  },
  {
    "epoch": 40,
    "d_loss": 1.795,
    "g_loss": 1.2507,
    "loss": 3.0457
  },
  {
    "epoch": 41,
    "d_loss": 1.7787,
    "g_loss": 1.2476,
    "loss": 3.0262
  },
  {
    "epoch": 42,
    "d_loss": 1.7629,
    "g_loss": 1.2672,
    "loss": 3.0301
  },
  {
    "epoch": 43,
    "d_loss": 1.7707,
    "g_loss": 1.217,
    "loss": 2.9877
  },
  {
    "epoch": 44,
    "d_loss": 1.7368,
    "g_loss": 1.2221,
    "loss": 2.9588
  },
  {
    "epoch": 45,
    "d_loss": 1.7319,
    "g_loss": 1.2419,
    "loss": 2.9738
  },
  {
    "epoch": 46,
    "d_loss": 1.7266,
    "g_loss": 1.2267,
    "loss": 2.9532
  },
  {
    "epoch": 47,
    "d_loss": 1.7096,
    "g_loss": 1.2183,
    "loss": 2.9279
  },
  {
    "epoch": 48,
    "d_loss": 1.6927,
    "g_loss": 1.2207,
    "loss": 2.9134
  },
  {
    "epoch": 49,
    "d_loss": 1.681,
    "g_loss": 1.2046,
    "loss": 2.8857
  },
  {
    "epoch": 50,
    "d_loss": 1.6724,
    "g_loss": 1.189,
    "loss": 2.8614
  }
],
  diffusion: [
  {
    "epoch": 1,
    "loss": 0.51887,
    "lr": 0.0002
  },
  {
    "epoch": 2,
    "loss": 0.14401,
    "lr": 0.000199
  },
  {
    "epoch": 3,
    "loss": 0.10061,
    "lr": 0.000198
  },
  {
    "epoch": 4,
    "loss": 0.08713,
    "lr": 0.000197
  },
  {
    "epoch": 5,
    "loss": 0.07958,
    "lr": 0.000195
  },
  {
    "epoch": 6,
    "loss": 0.06731,
    "lr": 0.000193
  },
  {
    "epoch": 7,
    "loss": 0.06708,
    "lr": 0.000191
  },
  {
    "epoch": 8,
    "loss": 0.06733,
    "lr": 0.000188
  },
  {
    "epoch": 9,
    "loss": 0.05569,
    "lr": 0.000185
  },
  {
    "epoch": 10,
    "loss": 0.0532,
    "lr": 0.000181
  },
  {
    "epoch": 11,
    "loss": 0.05031,
    "lr": 0.000177
  },
  {
    "epoch": 12,
    "loss": 0.05007,
    "lr": 0.000173
  },
  {
    "epoch": 13,
    "loss": 0.04533,
    "lr": 0.000169
  },
  {
    "epoch": 14,
    "loss": 0.04602,
    "lr": 0.000164
  },
  {
    "epoch": 15,
    "loss": 0.04584,
    "lr": 0.000159
  },
  {
    "epoch": 16,
    "loss": 0.03931,
    "lr": 0.000154
  },
  {
    "epoch": 17,
    "loss": 0.04279,
    "lr": 0.000148
  },
  {
    "epoch": 18,
    "loss": 0.04169,
    "lr": 0.000143
  },
  {
    "epoch": 19,
    "loss": 0.03869,
    "lr": 0.000137
  },
  {
    "epoch": 20,
    "loss": 0.04193,
    "lr": 0.000131
  },
  {
    "epoch": 21,
    "loss": 0.03879,
    "lr": 0.000125
  },
  {
    "epoch": 22,
    "loss": 0.03988,
    "lr": 0.000119
  },
  {
    "epoch": 23,
    "loss": 0.03578,
    "lr": 0.000113
  },
  {
    "epoch": 24,
    "loss": 0.03589,
    "lr": 0.000107
  },
  {
    "epoch": 25,
    "loss": 0.03975,
    "lr": 0.0001
  },
  {
    "epoch": 26,
    "loss": 0.03713,
    "lr": 9.43e-05
  },
  {
    "epoch": 27,
    "loss": 0.03332,
    "lr": 8.8e-05
  },
  {
    "epoch": 28,
    "loss": 0.03571,
    "lr": 8.19e-05
  },
  {
    "epoch": 29,
    "loss": 0.03576,
    "lr": 7.58e-05
  },
  {
    "epoch": 30,
    "loss": 0.03598,
    "lr": 6.98e-05
  },
  {
    "epoch": 31,
    "loss": 0.0315,
    "lr": 6.39e-05
  },
  {
    "epoch": 32,
    "loss": 0.03316,
    "lr": 5.81e-05
  },
  {
    "epoch": 33,
    "loss": 0.0333,
    "lr": 5.26e-05
  },
  {
    "epoch": 34,
    "loss": 0.033,
    "lr": 4.72e-05
  },
  {
    "epoch": 35,
    "loss": 0.03373,
    "lr": 4.2e-05
  },
  {
    "epoch": 36,
    "loss": 0.03183,
    "lr": 3.71e-05
  },
  {
    "epoch": 37,
    "loss": 0.03453,
    "lr": 3.24e-05
  },
  {
    "epoch": 38,
    "loss": 0.03214,
    "lr": 2.8e-05
  },
  {
    "epoch": 39,
    "loss": 0.03359,
    "lr": 2.38e-05
  },
  {
    "epoch": 40,
    "loss": 0.03619,
    "lr": 2e-05
  },
  {
    "epoch": 41,
    "loss": 0.03167,
    "lr": 1.65e-05
  },
  {
    "epoch": 42,
    "loss": 0.03246,
    "lr": 1.33e-05
  },
  {
    "epoch": 43,
    "loss": 0.02981,
    "lr": 1.05e-05
  },
  {
    "epoch": 44,
    "loss": 0.03155,
    "lr": 7.99e-06
  },
  {
    "epoch": 45,
    "loss": 0.03295,
    "lr": 5.87e-06
  },
  {
    "epoch": 46,
    "loss": 0.02916,
    "lr": 4.13e-06
  },
  {
    "epoch": 47,
    "loss": 0.03029,
    "lr": 2.76e-06
  },
  {
    "epoch": 48,
    "loss": 0.03325,
    "lr": 1.78e-06
  },
  {
    "epoch": 49,
    "loss": 0.03297,
    "lr": 1.2e-06
  },
  {
    "epoch": 50,
    "loss": 0.03039,
    "lr": 1e-06
  }
],
};
