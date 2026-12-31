#!/bin/bash
# 构建并签名 A2AWorker.apk
# 依赖：Android SDK build-tools 34.0.0、platform android-34
# 用法：
#   A2A_KS_PASS=<签名口令> ./build.sh
# 可选环境变量：
#   ANDROID_HOME      SDK 路径，默认 /opt/android-sdk
#   A2A_KEYSTORE      签名库路径，默认同目录 a2a.keystore
#   A2A_KEY_ALIAS     密钥别名，默认 a2a
#   A2A_KS_PASS       签名库口令（必填，仓库内不保存）
#   A2A_WORKER_DEPLOY 产物额外拷贝到的目录（可选，用于发布到网关）
set -e

export ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
BT="$ANDROID_HOME/build-tools/34.0.0"
AJ="$ANDROID_HOME/platforms/android-34/android.jar"
KS="${A2A_KEYSTORE:-a2a.keystore}"
ALIAS="${A2A_KEY_ALIAS:-a2a}"
KP="${A2A_KS_PASS:?请通过环境变量 A2A_KS_PASS 提供签名库口令}"

cd "$(dirname "$0")"
rm -rf build; mkdir -p build/classes build/dex

"$BT/aapt2" compile --dir res -o build/res.flata
"$BT/aapt2" link -o build/base.apk -I "$AJ" --manifest AndroidManifest.xml \
  --min-sdk-version 24 --target-sdk-version 34 --version-code 3 --version-name 1.2.0 \
  build/res.flata

javac -source 8 -target 8 -bootclasspath "$AJ" -classpath "$AJ" -d build/classes \
  $(find src -name "*.java")

"$BT/d8" --lib "$AJ" --min-api 24 --output build/dex $(find build/classes -name "*.class")

python3 - <<'PY'
import zipfile, shutil
shutil.copy("build/base.apk", "build/unsigned.apk")
with zipfile.ZipFile("build/unsigned.apk", "a", zipfile.ZIP_DEFLATED) as z:
    z.write("build/dex/classes.dex", "classes.dex")
PY

"$BT/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
"$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KP" --key-pass "pass:$KP" \
  --ks-key-alias "$ALIAS" --out A2AWorker.apk build/aligned.apk
"$BT/apksigner" verify A2AWorker.apk && echo "SIGN_OK"

if [ -n "${A2A_WORKER_DEPLOY:-}" ]; then
  cp A2AWorker.apk "$A2A_WORKER_DEPLOY/A2AWorker.apk"
  echo "已发布到 $A2A_WORKER_DEPLOY/A2AWorker.apk"
fi

"$BT/aapt2" dump badging A2AWorker.apk 2>/dev/null | head -4
ls -lh A2AWorker.apk
