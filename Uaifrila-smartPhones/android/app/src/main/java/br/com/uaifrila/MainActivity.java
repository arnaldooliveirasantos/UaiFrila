package br.com.uaifrila;

import com.facebook.react.ReactActivity;
import com.facebook.react.ReactActivityDelegate;
import com.facebook.react.defaults.DefaultReactActivityDelegate;

public class MainActivity extends ReactActivity {
  @Override
  protected String getMainComponentName() {
    return "Uaifrila";
  }

  @Override
  protected ReactActivityDelegate createReactActivityDelegate() {
    // false = sem Fabric / sem Bridgeless - arquitetura antiga (Paper)
    return new DefaultReactActivityDelegate(this, getMainComponentName(), false);
  }
}
