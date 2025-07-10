rustup target add aarch64-apple-ios
rustup target add aarch64-linux-android
cargo build --target aarch64-apple-ios --release
cargo build --target aarch64-linux-android --release
mv target/aarch64-apple-ios/release/libhnsw_lib.a ../../ios/lib/libhnsw_lib.a
mv target/aarch64-linux-android/release/libhnsw_lib.so ../../android/app/src/main/jniLibs/arm64-v8a/libhnsw_lib.so