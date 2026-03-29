import { getUncachableRevenueCatClient } from "./revenueCatClient.js";

import {
  listProjects,
  createProject,
  listApps,
  createApp,
  listAppPublicApiKeys,
  listProducts,
  createProduct,
  listEntitlements,
  createEntitlement,
  attachProductsToEntitlement,
  listOfferings,
  createOffering,
  updateOffering,
  listPackages,
  createPackages,
  attachProductsToPackage,
  type App,
  type Product,
  type Project,
  type Entitlement,
  type Offering,
  type Package,
} from "@replit/revenuecat-sdk";

const PROJECT_NAME = "ChibiFit";

const PRODUCT_IDENTIFIER = "chibifit_pro";
const PRODUCT_DISPLAY_NAME = "ChibiFit Pro";
const PRODUCT_USER_FACING_TITLE = "ChibiFit Pro — Lifetime";

const APP_STORE_APP_NAME = "ChibiFit iOS";
const APP_STORE_BUNDLE_ID = "com.chibifit.app";
const PLAY_STORE_APP_NAME = "ChibiFit Android";
const PLAY_STORE_PACKAGE_NAME = "com.chibifit.app";

const ENTITLEMENT_IDENTIFIER = "pro";
const ENTITLEMENT_DISPLAY_NAME = "ChibiFit Pro Access";

const OFFERING_IDENTIFIER = "default";
const OFFERING_DISPLAY_NAME = "Default Offering";

const PACKAGE_IDENTIFIER = "$rc_lifetime";
const PACKAGE_DISPLAY_NAME = "Lifetime Purchase";

const PRODUCT_PRICES = [
  { amount_micros: 4990000, currency: "USD" }, // $4.99
  { amount_micros: 4490000, currency: "EUR" }, // €4.49
];

type TestStorePricesResponse = {
  object: string;
  prices: { amount_micros: number; currency: string }[];
};

async function seedRevenueCat() {
  const client = await getUncachableRevenueCatClient();

  let project: Project;
  const { data: existingProjects, error: listProjectsError } =
    await listProjects({ client, query: { limit: 20 } });

  if (listProjectsError) throw new Error("Failed to list projects");

  const existingProject = existingProjects.items?.find(
    (p) => p.name === PROJECT_NAME
  );

  if (existingProject) {
    console.log("Project already exists:", existingProject.id);
    project = existingProject;
  } else {
    const { data: newProject, error } = await createProject({
      client,
      body: { name: PROJECT_NAME },
    });
    if (error) throw new Error("Failed to create project");
    console.log("Created project:", newProject.id);
    project = newProject;
  }

  const { data: apps, error: listAppsError } = await listApps({
    client,
    path: { project_id: project.id },
    query: { limit: 20 },
  });

  if (listAppsError || !apps || apps.items.length === 0) {
    throw new Error("No apps found");
  }

  let app: App | undefined = apps.items.find((a) => a.type === "test_store");
  let appStoreApp: App | undefined = apps.items.find(
    (a) => a.type === "app_store"
  );
  let playStoreApp: App | undefined = apps.items.find(
    (a) => a.type === "play_store"
  );

  if (!app) throw new Error("No test store app found");
  console.log("Test store app found:", app.id);

  if (!appStoreApp) {
    const { data: newApp, error } = await createApp({
      client,
      path: { project_id: project.id },
      body: {
        name: APP_STORE_APP_NAME,
        type: "app_store",
        app_store: { bundle_id: APP_STORE_BUNDLE_ID },
      },
    });
    if (error) throw new Error("Failed to create App Store app");
    appStoreApp = newApp;
    console.log("Created App Store app:", appStoreApp.id);
  } else {
    console.log("App Store app found:", appStoreApp.id);
  }

  if (!playStoreApp) {
    const { data: newApp, error } = await createApp({
      client,
      path: { project_id: project.id },
      body: {
        name: PLAY_STORE_APP_NAME,
        type: "play_store",
        play_store: { package_name: PLAY_STORE_PACKAGE_NAME },
      },
    });
    if (error) throw new Error("Failed to create Play Store app");
    playStoreApp = newApp;
    console.log("Created Play Store app:", playStoreApp.id);
  } else {
    console.log("Play Store app found:", playStoreApp.id);
  }

  const { data: existingProducts, error: listProductsError } =
    await listProducts({
      client,
      path: { project_id: project.id },
      query: { limit: 100 },
    });

  if (listProductsError) throw new Error("Failed to list products");

  const ensureProduct = async (
    targetApp: App,
    label: string,
    identifier: string,
    isTestStore: boolean
  ): Promise<Product> => {
    const existing = existingProducts.items?.find(
      (p) => p.store_identifier === identifier && p.app_id === targetApp.id
    );
    if (existing) {
      console.log(label + " product already exists:", existing.id);
      return existing;
    }

    const body: Parameters<typeof createProduct>[0]["body"] = {
      store_identifier: identifier,
      app_id: targetApp.id,
      type: "non_consumable",
      display_name: PRODUCT_DISPLAY_NAME,
    };

    if (isTestStore) {
      body.title = PRODUCT_USER_FACING_TITLE;
    }

    const { data: created, error } = await createProduct({
      client,
      path: { project_id: project.id },
      body,
    });
    if (error) throw new Error("Failed to create " + label + " product: " + JSON.stringify(error));
    console.log("Created " + label + " product:", created.id);
    return created;
  };

  const testStoreProduct = await ensureProduct(
    app,
    "Test Store",
    PRODUCT_IDENTIFIER,
    true
  );
  const appStoreProduct = await ensureProduct(
    appStoreApp,
    "App Store",
    PRODUCT_IDENTIFIER,
    false
  );
  const playStoreProduct = await ensureProduct(
    playStoreApp,
    "Play Store",
    PRODUCT_IDENTIFIER,
    false
  );

  console.log("Adding test store prices for product:", testStoreProduct.id);
  const { error: priceError } = await client.post<TestStorePricesResponse>({
    url: "/projects/{project_id}/products/{product_id}/test_store_prices",
    path: { project_id: project.id, product_id: testStoreProduct.id },
    body: { prices: PRODUCT_PRICES },
  });

  if (priceError) {
    if (
      priceError &&
      typeof priceError === "object" &&
      "type" in priceError &&
      priceError["type"] === "resource_already_exists"
    ) {
      console.log("Test store prices already exist");
    } else {
      throw new Error("Failed to add test store prices: " + JSON.stringify(priceError));
    }
  } else {
    console.log("Added test store prices");
  }

  let entitlement: Entitlement | undefined;
  const { data: existingEntitlements, error: listEntitlementsError } =
    await listEntitlements({
      client,
      path: { project_id: project.id },
      query: { limit: 20 },
    });

  if (listEntitlementsError) throw new Error("Failed to list entitlements");

  const existingEntitlement = existingEntitlements.items?.find(
    (e) => e.lookup_key === ENTITLEMENT_IDENTIFIER
  );

  if (existingEntitlement) {
    console.log("Entitlement already exists:", existingEntitlement.id);
    entitlement = existingEntitlement;
  } else {
    const { data: newEntitlement, error } = await createEntitlement({
      client,
      path: { project_id: project.id },
      body: {
        lookup_key: ENTITLEMENT_IDENTIFIER,
        display_name: ENTITLEMENT_DISPLAY_NAME,
      },
    });
    if (error) throw new Error("Failed to create entitlement");
    console.log("Created entitlement:", newEntitlement.id);
    entitlement = newEntitlement;
  }

  const { error: attachEntitlementError } = await attachProductsToEntitlement({
    client,
    path: { project_id: project.id, entitlement_id: entitlement.id },
    body: {
      product_ids: [
        testStoreProduct.id,
        appStoreProduct.id,
        playStoreProduct.id,
      ],
    },
  });

  if (attachEntitlementError) {
    if (attachEntitlementError.type === "unprocessable_entity_error") {
      console.log("Products already attached to entitlement");
    } else {
      throw new Error("Failed to attach products to entitlement");
    }
  } else {
    console.log("Attached products to entitlement");
  }

  let offering: Offering | undefined;
  const { data: existingOfferings, error: listOfferingsError } =
    await listOfferings({
      client,
      path: { project_id: project.id },
      query: { limit: 20 },
    });

  if (listOfferingsError) throw new Error("Failed to list offerings");

  const existingOffering = existingOfferings.items?.find(
    (o) => o.lookup_key === OFFERING_IDENTIFIER
  );

  if (existingOffering) {
    console.log("Offering already exists:", existingOffering.id);
    offering = existingOffering;
  } else {
    const { data: newOffering, error } = await createOffering({
      client,
      path: { project_id: project.id },
      body: {
        lookup_key: OFFERING_IDENTIFIER,
        display_name: OFFERING_DISPLAY_NAME,
      },
    });
    if (error) throw new Error("Failed to create offering");
    console.log("Created offering:", newOffering.id);
    offering = newOffering;
  }

  if (!offering.is_current) {
    const { error } = await updateOffering({
      client,
      path: { project_id: project.id, offering_id: offering.id },
      body: { is_current: true },
    });
    if (error) throw new Error("Failed to set offering as current");
    console.log("Set offering as current");
  }

  let pkg: Package | undefined;
  const { data: existingPackages, error: listPackagesError } =
    await listPackages({
      client,
      path: { project_id: project.id, offering_id: offering.id },
      query: { limit: 20 },
    });

  if (listPackagesError) throw new Error("Failed to list packages");

  const existingPackage = existingPackages.items?.find(
    (p) => p.lookup_key === PACKAGE_IDENTIFIER
  );

  if (existingPackage) {
    console.log("Package already exists:", existingPackage.id);
    pkg = existingPackage;
  } else {
    const { data: newPackage, error } = await createPackages({
      client,
      path: { project_id: project.id, offering_id: offering.id },
      body: {
        lookup_key: PACKAGE_IDENTIFIER,
        display_name: PACKAGE_DISPLAY_NAME,
      },
    });
    if (error) throw new Error("Failed to create package");
    console.log("Created package:", newPackage.id);
    pkg = newPackage;
  }

  const { error: attachPackageError } = await attachProductsToPackage({
    client,
    path: { project_id: project.id, package_id: pkg.id },
    body: {
      products: [
        { product_id: testStoreProduct.id, eligibility_criteria: "all" },
        { product_id: appStoreProduct.id, eligibility_criteria: "all" },
        { product_id: playStoreProduct.id, eligibility_criteria: "all" },
      ],
    },
  });

  if (attachPackageError) {
    if (
      attachPackageError.type === "unprocessable_entity_error" &&
      attachPackageError.message?.includes("Cannot attach product")
    ) {
      console.log("Package already has product attached");
    } else {
      throw new Error(
        "Failed to attach products to package: " +
          JSON.stringify(attachPackageError)
      );
    }
  } else {
    console.log("Attached products to package");
  }

  const { data: testStoreApiKeys } = await listAppPublicApiKeys({
    client,
    path: { project_id: project.id, app_id: app.id },
  });
  const { data: appStoreApiKeys } = await listAppPublicApiKeys({
    client,
    path: { project_id: project.id, app_id: appStoreApp.id },
  });
  const { data: playStoreApiKeys } = await listAppPublicApiKeys({
    client,
    path: { project_id: project.id, app_id: playStoreApp.id },
  });

  console.log("\n====================");
  console.log("RevenueCat setup complete!");
  console.log("Project ID:", project.id);
  console.log("Test Store App ID:", app.id);
  console.log("App Store App ID:", appStoreApp.id);
  console.log("Play Store App ID:", playStoreApp.id);
  console.log("Entitlement Identifier:", ENTITLEMENT_IDENTIFIER);
  console.log(
    "Public API Keys - Test Store:",
    testStoreApiKeys?.items.map((i) => i.key).join(", ") ?? "N/A"
  );
  console.log(
    "Public API Keys - App Store:",
    appStoreApiKeys?.items.map((i) => i.key).join(", ") ?? "N/A"
  );
  console.log(
    "Public API Keys - Play Store:",
    playStoreApiKeys?.items.map((i) => i.key).join(", ") ?? "N/A"
  );
  console.log("====================\n");
}

seedRevenueCat().catch(console.error);
