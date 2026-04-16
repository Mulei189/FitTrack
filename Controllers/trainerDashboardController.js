import express from "express";
import path from "path";

// Serve trainer progress monitoring page
export const getTrainerProgressPage = (req, res) => {
    try {
        // Check if user is authenticated and is a trainer
        if (!req.user || (req.user.role !== 'trainer' && req.user.role !== 'admin')) {
            return res.status(403).json({ 
                success: false, 
                message: "Access denied. Trainers and admins only." 
            });
        }

        // Serve the HTML file
        const filePath = path.join(process.cwd(), 'public', 'trainer-progress.html');
        res.sendFile(filePath);
    } catch (error) {
        console.error("Error serving trainer progress page:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error loading progress page" 
        });
    }
};

// Serve main trainer dashboard
export const getTrainerDashboard = (req, res) => {
    try {
        if (!req.user || (req.user.role !== 'trainer' && req.user.role !== 'admin')) {
            return res.status(403).json({ 
                success: false, 
                message: "Access denied. Trainers and admins only." 
            });
        }

        // Create a simple dashboard HTML
        const dashboardHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Trainer Dashboard - FitTrack</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body class="bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow-sm border-b">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between items-center h-16">
                <div class="flex items-center">
                    <i class="fas fa-dumbbell text-blue-600 text-2xl mr-3"></i>
                    <h1 class="text-xl font-bold text-gray-900">FitTrack Trainer Portal</h1>
                </div>
                <div class="flex items-center space-x-4">
                    <span class="text-gray-600">Welcome, ${req.user.name}</span>
                    <button onclick="logout()" class="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm">
                        <i class="fas fa-sign-out-alt mr-2"></i>Logout
                    </button>
                </div>
            </div>
        </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <!-- Page Title -->
        <div class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900">Trainer Dashboard</h2>
            <p class="text-gray-600 mt-1">Manage your members and track their progress</p>
        </div>

        <!-- Quick Actions -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <a href="/trainer/progress" class="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                <div class="flex items-center">
                    <div class="flex-shrink-0 bg-blue-100 rounded-lg p-3">
                        <i class="fas fa-chart-line text-blue-600 text-xl"></i>
                    </div>
                    <div class="ml-4">
                        <h3 class="text-lg font-medium text-gray-900">Progress Monitoring</h3>
                        <p class="text-sm text-gray-600">Track member progress</p>
                    </div>
                </div>
            </a>

            <a href="/trainer/members" class="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                <div class="flex items-center">
                    <div class="flex-shrink-0 bg-green-100 rounded-lg p-3">
                        <i class="fas fa-users text-green-600 text-xl"></i>
                    </div>
                    <div class="ml-4">
                        <h3 class="text-lg font-medium text-gray-900">Members</h3>
                        <p class="text-sm text-gray-600">View assigned members</p>
                    </div>
                </div>
            </a>

            <a href="/trainer/workouts" class="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                <div class="flex items-center">
                    <div class="flex-shrink-0 bg-purple-100 rounded-lg p-3">
                        <i class="fas fa-dumbbell text-purple-600 text-xl"></i>
                    </div>
                    <div class="ml-4">
                        <h3 class="text-lg font-medium text-gray-900">Workout Plans</h3>
                        <p class="text-sm text-gray-600">Create workout routines</p>
                    </div>
                </div>
            </a>

            <a href="/trainer/communication" class="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                <div class="flex items-center">
                    <div class="flex-shrink-0 bg-orange-100 rounded-lg p-3">
                        <i class="fas fa-comments text-orange-600 text-xl"></i>
                    </div>
                    <div class="ml-4">
                        <h3 class="text-lg font-medium text-gray-900">Communication</h3>
                        <p class="text-sm text-gray-600">Member notes & messages</p>
                    </div>
                </div>
            </a>
        </div>

        <!-- Recent Activity -->
        <div class="bg-white rounded-lg shadow">
            <div class="px-6 py-4 border-b border-gray-200">
                <h3 class="text-lg font-medium text-gray-900">Recent Activity</h3>
            </div>
            <div class="p-6">
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-chart-bar text-4xl mb-4"></i>
                    <p>Click on "Progress Monitoring" to view detailed member progress analytics</p>
                </div>
            </div>
        </div>
    </main>

    <script>
        function logout() {
            localStorage.removeItem('authToken');
            window.location.href = '/login.html';
        }
    </script>
</body>
</html>`;
        
        res.send(dashboardHTML);
    } catch (error) {
        console.error("Error serving trainer dashboard:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error loading dashboard" 
        });
    }
};
