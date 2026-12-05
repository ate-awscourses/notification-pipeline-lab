import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// REPLACE THIS WITH YOUR RASPBERRY PI 5 IP ADDRESS
const API_BASE = "http://192.168.1.212:8000";

export default function App() {
  const [health, setHealth] = useState("checking...");
  const [channel, setChannel] = useState("EMAIL");
  const [recipient, setRecipient] = useState("andyte.awscourses@gmail.com");
  const [message, setMessage] = useState("Hello from my React Native app!");
  const [submitting, setSubmitting] = useState(false);
  const [items, setItems] = useState([]);
  const [apiError, setApiError] = useState(null);

  const checkHealth = async () => {
    try {
      const res = await fetch(`${API_BASE}/health`);
      const data = await res.json();
      setHealth(res.ok ? `OK (${data.dynamodb} / ${data.sqs})` : `ERROR: ${data.detail}`);
    } catch (err) {
      setHealth(`OFFLINE: ${err.message}`);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`${API_BASE}/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `{ notifications { id channel recipient message status error createdAt } }`,
        }),
      });
      const json = await res.json();
      if (json.data?.notifications) {
        setItems(json.data.notifications);
        setApiError(null);
      }
    } catch (err) {
      setApiError(err.message);
    }
  };

  useEffect(() => {
    checkHealth();
    fetchNotifications();
    const timer = setInterval(() => {
      checkHealth();
      fetchNotifications();
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const switchChannel = (next) => {
    setChannel(next);
    setRecipient(next === "EMAIL" ? "andyte.awscourses@gmail.com" : "+1");
  };

  const sendNotification = async () => {
    setSubmitting(true);
    setApiError(null);
    try {
      const query = `
        mutation($channel: String!, $recipient: String!, $message: String!) {
          sendNotification(channel: $channel, recipient: $recipient, message: $message) {
            id
            status
          }
        }
      `;
      const res = await fetch(`${API_BASE}/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          variables: { channel, recipient, message },
        }),
      });
      const json = await res.json();
      if (json.errors) {
        setApiError(json.errors[0].message);
      } else {
        await fetchNotifications();
      }
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const badgeColor = (status) => {
    if (status === "SENT") return "#1e8e3e";
    if (status === "FAILED") return "#d93025";
    return "#f9ab00";
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Notification Pipeline</Text>

        <View style={[styles.banner, { backgroundColor: health.startsWith("OK") ? "#e6f4ea" : "#fce8e6" }]}>
          <Text style={styles.bannerText}>Pipeline Health: {health}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            {["EMAIL", "SMS"].map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => switchChannel(c)}
                style={[styles.toggle, channel === c && styles.toggleActive]}
              >
                <Text style={[styles.toggleText, channel === c && styles.toggleTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>{channel === "EMAIL" ? "Recipient Email" : "Phone (+1XXXXXXXXXX)"}</Text>
          <TextInput style={styles.input} value={recipient} onChangeText={setRecipient} autoCapitalize="none" />

          <Text style={styles.label}>Message</Text>
          <TextInput style={styles.input} value={message} onChangeText={setMessage} multiline />

          <TouchableOpacity style={styles.button} onPress={sendNotification} disabled={submitting}>
            <Text style={styles.buttonText}>{submitting ? "Sending..." : `Send ${channel}`}</Text>
          </TouchableOpacity>

          {apiError && <Text style={styles.errorText}>API Error: {apiError}</Text>}
        </View>

        <Text style={styles.sectionTitle}>Live History (DynamoDB)</Text>
        {items.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <View style={styles.itemHeader}>
              <Text style={styles.itemChannel}>{item.channel} → {item.recipient}</Text>
              <Text style={[styles.badge, { backgroundColor: badgeColor(item.status) }]}>{item.status}</Text>
            </View>
            <Text style={styles.itemMsg}>{item.message}</Text>
            {item.error && <Text style={styles.errorText}>Error: {item.error}</Text>}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f5f7fa" },
  container: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 12, color: "#1f2937" },
  banner: { padding: 10, borderRadius: 8, marginBottom: 14 },
  bannerText: { fontSize: 13, fontWeight: "600", color: "#1f2937" },
  card: { backgroundColor: "#fff", padding: 14, borderRadius: 12, marginBottom: 18, elevation: 2 },
  row: { flexDirection: "row", gap: 10, marginBottom: 12 },
  toggle: { flex: 1, padding: 10, borderRadius: 8, backgroundColor: "#e5e7eb", alignItems: "center" },
  toggleActive: { backgroundColor: "#2563eb" },
  toggleText: { fontWeight: "600", color: "#374151" },
  toggleTextActive: { color: "#fff" },
  label: { fontSize: 13, fontWeight: "600", color: "#4b5563", marginBottom: 4 },
  input: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 8, padding: 10, marginBottom: 12, backgroundColor: "#fafafa" },
  button: { backgroundColor: "#2563eb", padding: 14, borderRadius: 8, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  sectionTitle: { fontSize: 17, fontWeight: "700", marginBottom: 10, color: "#1f2937" },
  itemCard: { backgroundColor: "#fff", padding: 12, borderRadius: 10, marginBottom: 10 },
  itemHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  itemChannel: { fontWeight: "600", fontSize: 13, color: "#111827", flex: 1, marginRight: 8 },
  badge: { color: "#fff", fontSize: 11, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: "hidden" },
  itemMsg: { color: "#374151", fontSize: 14 },
  errorText: { color: "#d93025", fontSize: 12, marginTop: 6 },
});
